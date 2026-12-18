import { test, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import request from "supertest";
import jwt from "jsonwebtoken";
import express from "express";
import { requireAuth } from "../../src/middlewares/auth.middleware.ts";
import { requireRole } from "../../src/middlewares/authorize.middleware.ts";

import { sequelize } from "../../src/config/database.js";

// ========================================
// PROTECCIÓN DEL ENTORNO
// ========================================

const DEVELOPMENT_HOST =
  "ep-noisy-butterfly-bgapsdet.c-9.eu-central-1.aws.neon.tech";

const databaseUrl = new URL(process.env.DATABASE_URL);

if (process.env.TF023_DISPOSABLE) {
  const { verifyDisposable } = await import("../helpers/disposable.js");
  await verifyDisposable(sequelize);
} else if (
  databaseUrl.hostname !== DEVELOPMENT_HOST ||
  process.env.NODE_ENV === "production"
) {
  throw new Error(
    "Operación bloqueada: los tests solo pueden ejecutarse en development.",
  );
}

process.env.NODE_ENV = "test";

const { default: app } = await import("../../src/app.js");

const { User, UserSession } = await import("../../src/models/associations.js");

const { hashPassword, getJwtSecret, AUTH_COOKIE_NAME, REFRESH_COOKIE_NAME } =
  await import("../../src/services/auth.service.js");

const { CSRF_COOKIE_NAME } =
  await import("../../src/middlewares/csrf.middleware.js");

// ========================================
// USUARIOS TEMPORALES
// ========================================

const TEST_PASSWORD = "Prueba2026!";

async function withTestUser(callback) {
  const uniqueId = randomUUID().replace(/-/g, "").slice(0, 8);

  const user = await User.create({
    username: `Tst${uniqueId}`,
    email: `test-${uniqueId}@example.com`,
    password_hash: await hashPassword(TEST_PASSWORD),
    role: "user",
    subscription_type: "free",
    is_active: true,
  });

  try {
    await callback(user);
  } finally {
    // Eliminamos exclusivamente los datos del usuario de prueba.
    await UserSession.destroy({
      where: { user_id: user.id },
    });

    await User.destroy({
      where: { id: user.id },
    });
  }
}

// ========================================
// GESTIÓN DE COOKIES
// ========================================

function getCookie(response, name) {
  const cookies = response.headers["set-cookie"] ?? [];

  const cookie = cookies.find((value) => value.startsWith(`${name}=`));

  assert.ok(cookie, `No se recibió la cookie ${name}`);

  return cookie.split(";")[0];
}

function getCookieValue(cookie) {
  return decodeURIComponent(cookie.slice(cookie.indexOf("=") + 1));
}

async function loginUser(user) {
  const response = await request(app).post("/api/auth/login").send({
    identifier: user.username,
    password: TEST_PASSWORD,
  });

  assert.equal(response.status, 200);

  const access = getCookie(response, AUTH_COOKIE_NAME);
  const refresh = getCookie(response, REFRESH_COOKIE_NAME);
  const csrf = getCookie(response, CSRF_COOKIE_NAME);

  return {
    access,
    refresh,
    csrf,
    csrfToken: getCookieValue(csrf),
    cookies: [access, refresh, csrf].join("; "),
  };
}

// ========================================
// AUTENTICACIÓN REAL
// ========================================

test("Login permite consultar la identidad del usuario", async () => {
  await withTestUser(async (user) => {
    const session = await loginUser(user);

    const response = await request(app)
      .get("/api/auth/me")
      .set("Cookie", session.cookies);

    assert.equal(response.status, 200);
    assert.equal(response.body.user.id, user.id);
    assert.equal(response.body.user.username, user.username);
    assert.equal(response.body.user.role, "user");
    assert.equal(response.body.user.subscription_type, "free");

    assert.equal(response.body.user.password_hash, undefined);
    assert.equal(response.body.user.sessionId, undefined);
  });
});

// ========================================
// REVOCACIÓN REAL DE SESIONES
// ========================================

test("Logout revoca la sesión e impide reutilizar el JWT anterior", async () => {
  await withTestUser(async (user) => {
    const session = await loginUser(user);

    const accessToken = getCookieValue(session.access);

    const payload = jwt.verify(accessToken, getJwtSecret(), {
      algorithms: ["HS256"],
      issuer: "trainflow-api",
      audience: "trainflow-web",
    });

    // Comprobamos la sesión antes del logout.
    const activeSession = await UserSession.findByPk(payload.sid);

    assert.ok(activeSession);
    assert.equal(activeSession.user_id, user.id);
    assert.equal(activeSession.revoked_at, null);

    // Rechazamos un logout con CSRF incorrecto.
    const rejectedLogout = await request(app)
      .post("/api/auth/logout")
      .set("Cookie", session.cookies)
      .set("x-csrf-token", "token-incorrecto");

    assert.equal(rejectedLogout.status, 403);

    // Cerramos sesión correctamente.
    const logout = await request(app)
      .post("/api/auth/logout")
      .set("Cookie", session.cookies)
      .set("x-csrf-token", session.csrfToken);

    assert.equal(logout.status, 204);

    // Verificamos la revocación en PostgreSQL.
    const revokedSession = await UserSession.findByPk(payload.sid);

    assert.ok(revokedSession);
    assert.ok(revokedSession.revoked_at instanceof Date);

    // Verificamos que el JWT todavía no ha caducado.
    assert.ok(payload.exp > Math.floor(Date.now() / 1000));

    // Intentamos reutilizar la cookie antigua.
    const replay = await request(app)
      .get("/api/auth/me")
      .set("Cookie", session.access);

    assert.equal(replay.status, 401);
    assert.equal(replay.body.message, "Sesión no válida.");
  });
});

// ========================================
// CIERRE DE CONEXIONES
// ========================================

after(async () => {
  await sequelize.close();
});
// ========================================
// RENOVACIÓN DE SESIONES
// ========================================

test("Refresh renueva la sesión e invalida los tokens anteriores", async () => {
  await withTestUser(async (user) => {
    const original = await loginUser(user);

    const originalPayload = jwt.verify(
      getCookieValue(original.access),
      getJwtSecret(),
      {
        algorithms: ["HS256"],
        issuer: "trainflow-api",
        audience: "trainflow-web",
      },
    );

    // Renovamos la sesión.
    const renewal = await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", original.cookies)
      .set("x-csrf-token", original.csrfToken);

    assert.equal(renewal.status, 200);

    const newAccess = getCookie(renewal, AUTH_COOKIE_NAME);
    const newRefresh = getCookie(renewal, REFRESH_COOKIE_NAME);
    const newCsrf = getCookie(renewal, CSRF_COOKIE_NAME);

    // Los tres tokens deben cambiar.
    assert.notEqual(newAccess, original.access);
    assert.notEqual(newRefresh, original.refresh);
    assert.notEqual(newCsrf, original.csrf);

    const newPayload = jwt.verify(getCookieValue(newAccess), getJwtSecret(), {
      algorithms: ["HS256"],
      issuer: "trainflow-api",
      audience: "trainflow-web",
    });

    // El usuario sigue siendo el mismo, pero la sesión cambia.
    assert.equal(newPayload.sub, originalPayload.sub);
    assert.notEqual(newPayload.sid, originalPayload.sid);

    // Comprobamos ambas sesiones en PostgreSQL.
    const oldSession = await UserSession.findByPk(originalPayload.sid);

    const newSession = await UserSession.findByPk(newPayload.sid);

    assert.ok(oldSession.revoked_at instanceof Date);
    assert.ok(newSession);
    assert.equal(newSession.revoked_at, null);
    assert.equal(newSession.user_id, user.id);

    // El JWT anterior debe ser rechazado.
    const oldAccess = await request(app)
      .get("/api/auth/me")
      .set("Cookie", original.access);

    assert.equal(oldAccess.status, 401);
    assert.equal(oldAccess.body.message, "Sesión no válida.");

    // El nuevo JWT debe funcionar.
    const currentAccess = await request(app)
      .get("/api/auth/me")
      .set("Cookie", newAccess);

    assert.equal(currentAccess.status, 200);
    assert.equal(currentAccess.body.user.id, user.id);

    // Intentamos reutilizar el refresh token anterior.
    const replay = await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", original.cookies)
      .set("x-csrf-token", original.csrfToken);

    assert.equal(replay.status, 401);
    assert.equal(replay.body.message, "Sesión no válida.");
    assert.equal(replay.headers["set-cookie"], undefined);
  });
});

// ========================================
// RENOVACIÓN CONCURRENTE
// ========================================

test("Solo una renovación simultánea del mismo refresh token tiene éxito", async () => {
  await withTestUser(async (user) => {
    const session = await loginUser(user);

    const refreshRequest = () =>
      request(app)
        .post("/api/auth/refresh")
        .set("Cookie", session.cookies)
        .set("x-csrf-token", session.csrfToken);

    // Lanzamos dos peticiones concurrentes.
    const results = await Promise.all([refreshRequest(), refreshRequest()]);

    const statuses = results
      .map((result) => result.status)
      .sort((a, b) => a - b);

    // Solo una petición puede renovar la sesión.
    assert.deepEqual(statuses, [200, 401]);

    const rejected = results.find((result) => result.status === 401);

    assert.equal(rejected.body.message, "Sesión no válida.");
    assert.equal(rejected.headers["set-cookie"], undefined);

    // Solo debe existir una sesión sin revocar.
    const activeSessions = await UserSession.count({
      where: {
        user_id: user.id,
        revoked_at: null,
      },
    });

    assert.equal(activeSessions, 1);

    // Deben existir la sesión original y su sustituta.
    const totalSessions = await UserSession.count({
      where: {
        user_id: user.id,
      },
    });

    assert.equal(totalSessions, 2);
  });
});
const raceCases = [
  { first: "refresh", second: "refresh", statuses: [200, 401] },
  { first: "refresh", second: "logout", statuses: [200, 204] },
  { first: "logout", second: "refresh", statuses: [204, 401] },
];

function barrier() {
  let release;
  const wait = new Promise((resolve) => { release = resolve; });
  return { wait, release };
}

for (const { first, second, statuses } of raceCases) {
  test(`TF-075: ${first} gana el bloqueo frente a ${second}`, {
    skip: !process.env.TF023_DISPOSABLE && "Solo PostgreSQL desechable verificado",
    timeout: 15000,
  }, async () => {
    await withTestUser(async (user) => {
      const original = await loginUser(user);
      const independent = await loginUser(user);
      const sessionId = (access) => jwt.decode(getCookieValue(access)).sid;
      const originalId = sessionId(original.access);
      const independentId = sessionId(independent.access);
      const mutate = (operation, credentials) => request(app)
        .post(`/api/auth/${operation}`)
        .set("Cookie", credentials.cookies)
        .set("x-csrf-token", credentials.csrfToken)
        .set("x-expected-user-id", user.id)
        .timeout(8000);
      const readIdentity = (access) => request(app).get("/api/auth/me").set("Cookie", access);

      const locked = barrier();
      const secondStarted = barrier();
      const finishFirst = barrier();
      let queries = 0;
      const hook = "tf075-ordered-session-race";
      UserSession.addHook("beforeFind", hook, (options) => {
        if (options.lock && ++queries === 2) secondStarted.release();
      });
      UserSession.addHook("afterFind", hook, async (row, options) => {
        if (!options.lock || queries !== 1 || row?.id !== originalId) return;
        locked.release();
        await finishFirst.wait;
      });

      let winner;
      let loser;
      let responses;
      try {
        winner = mutate(first, original).then((response) => response);
        await Promise.race([locked.wait, winner.then(() => assert.fail("La primera operación no tomó el bloqueo"))]);
        loser = mutate(second, original).then((response) => response);
        await Promise.race([secondStarted.wait, loser.then(() => assert.fail("La segunda operación no intentó bloquear"))]);
        finishFirst.release();
        responses = await Promise.all([winner, loser]);
      } finally {
        finishFirst.release();
        await Promise.allSettled([winner, loser]);
        UserSession.removeHook("beforeFind", hook);
        UserSession.removeHook("afterFind", hook);
      }

      assert.deepEqual(responses.map(({ status }) => status), statuses);
      const rows = await UserSession.findAll({ where: { user_id: user.id } });
      assert.ok(rows.find(({ id }) => id === originalId)?.revoked_at instanceof Date);
      assert.equal(rows.find(({ id }) => id === independentId)?.revoked_at, null);
      assert.equal((await readIdentity(original.access)).status, 401);
      assert.equal((await readIdentity(independent.access)).status, 200);
      assert.equal((await mutate("refresh", original)).status, 401);

      if (first === "logout") {
        assert.deepEqual(rows.map(({ id }) => id).sort(), [originalId, independentId].sort());
        return;
      }

      // Si logout llegó segundo, su 204 no revoca la sucesora.
      const access = getCookie(responses[0], AUTH_COOKIE_NAME);
      const refresh = getCookie(responses[0], REFRESH_COOKIE_NAME);
      const csrf = getCookie(responses[0], CSRF_COOKIE_NAME);
      const nextId = sessionId(access);
      assert.deepEqual(rows.map(({ id }) => id).sort(), [originalId, independentId, nextId].sort());
      assert.equal(rows.find(({ id }) => id === nextId)?.revoked_at, null);
      assert.equal((await readIdentity(access)).status, 200);
      assert.equal((await mutate("refresh", {
        cookies: [access, refresh, csrf].join("; "),
        csrfToken: getCookieValue(csrf),
      })).status, 200);
    });
  });
}

// ========================================
// CADUCIDAD DE SESIONES
// ========================================

test("requireAuth rechaza una sesión caducada aunque el JWT siga vigente", async () => {
  await withTestUser(async (user) => {
    const session = await loginUser(user);

    const payload = jwt.verify(getCookieValue(session.access), getJwtSecret(), {
      algorithms: ["HS256"],
      issuer: "trainflow-api",
      audience: "trainflow-web",
    });

    // Simulamos la caducidad de la sesión en PostgreSQL.
    await UserSession.update(
      {
        expires_at: new Date(Date.now() - 60000),
      },
      {
        where: {
          id: payload.sid,
          user_id: user.id,
        },
      },
    );

    // El JWT todavía debe estar vigente.
    assert.ok(payload.exp > Math.floor(Date.now() / 1000));

    const response = await request(app)
      .get("/api/auth/me")
      .set("Cookie", session.access);

    assert.equal(response.status, 401);
    assert.equal(response.body.message, "Sesión no válida.");
  });
});

// ========================================
// PROPIEDAD DE SESIONES
// ========================================

test("requireAuth rechaza una sesión perteneciente a otro usuario", async () => {
  await withTestUser(async (firstUser) => {
    await withTestUser(async (secondUser) => {
      const session = await loginUser(firstUser);

      const payload = jwt.verify(
        getCookieValue(session.access),
        getJwtSecret(),
        {
          algorithms: ["HS256"],
          issuer: "trainflow-api",
          audience: "trainflow-web",
        },
      );

      // Generamos un JWT de prueba con identidad y sesión incompatibles.
      const mismatchedToken = jwt.sign(
        {
          sub: secondUser.id,
          sid: payload.sid,
          username: secondUser.username,
          role: "user",
        },
        getJwtSecret(),
        {
          algorithm: "HS256",
          issuer: "trainflow-api",
          audience: "trainflow-web",
          expiresIn: "15m",
        },
      );

      const response = await request(app)
        .get("/api/auth/me")
        .set("Cookie", `${AUTH_COOKIE_NAME}=${mismatchedToken}`);

      assert.equal(response.status, 401);
      assert.equal(response.body.message, "Sesión no válida.");
    });
  });
});

// ========================================
// DESACTIVACIÓN DE USUARIOS
// ========================================

test("requireAuth rechaza un usuario desactivado después del login", async () => {
  await withTestUser(async (user) => {
    const session = await loginUser(user);

    // Desactivamos únicamente el usuario temporal.
    await User.update({ is_active: false }, { where: { id: user.id } });

    const response = await request(app)
      .get("/api/auth/me")
      .set("Cookie", session.access);

    assert.equal(response.status, 401);
    assert.equal(response.body.message, "Usuario no disponible.");
  });
});
// ========================================
// AUTORIZACIÓN ADMINISTRATIVA
// ========================================

// Aplicación exclusiva para comprobar los middlewares.
const adminTestApp = express();

adminTestApp.get(
  "/admin-test",
  requireAuth,
  requireRole("admin"),
  (req, res) => {
    return res.status(200).json({
      message: "Acceso de administrador autorizado.",
    });
  },
);

// Acceso sin autenticación.
test("Ruta administrativa rechaza peticiones sin autenticación", async () => {
  const response = await request(adminTestApp).get("/admin-test");

  assert.equal(response.status, 401);
  assert.equal(response.body.message, "Autenticación requerida.");
});

// Usuario Free sin permisos administrativos.
test("Ruta administrativa rechaza un usuario free", async () => {
  await withTestUser(async (user) => {
    const session = await loginUser(user);

    const response = await request(adminTestApp)
      .get("/admin-test")
      .set("Cookie", session.access);

    assert.equal(response.status, 403);
    assert.equal(
      response.body.message,
      "No tienes permisos para realizar esta operación.",
    );
  });
});

// Usuario Premium sin permisos administrativos.
test("Ruta administrativa rechaza un usuario premium", async () => {
  await withTestUser(async (user) => {
    await User.update(
      { subscription_type: "premium" },
      { where: { id: user.id } },
    );

    const session = await loginUser(user);

    const response = await request(adminTestApp)
      .get("/admin-test")
      .set("Cookie", session.access);

    assert.equal(response.status, 403);
  });
});

// Revocación de permisos administrativos.
test("Ruta administrativa rechaza un administrador al retirarle el rol", async () => {
  await withTestUser(async (user) => {
    await User.update({ role: "admin" }, { where: { id: user.id } });

    const session = await loginUser(user);

    const authorized = await request(adminTestApp)
      .get("/admin-test")
      .set("Cookie", session.access);

    assert.equal(authorized.status, 200);
    assert.equal(
      authorized.body.message,
      "Acceso de administrador autorizado.",
    );

    // Retiramos los permisos sin renovar el JWT.
    await User.update({ role: "user" }, { where: { id: user.id } });

    const rejected = await request(adminTestApp)
      .get("/admin-test")
      .set("Cookie", session.access);

    assert.equal(rejected.status, 403);
  });
});
// ========================================
// ROLLBACK DE RENOVACIÓN
// ========================================

test("Refresh revierte la renovación si falla la generación del JWT", async () => {
  await withTestUser(async (user) => {
    const { login, rotateSession } =
      await import("../../src/services/auth.service.js");

    // Iniciamos sesión directamente desde el servicio
    // para no consumir otra petición del rate limiter.
    const session = await login({
      identifier: user.username,
      password: TEST_PASSWORD,
    });

    const originalSecret = process.env.JWT_SECRET;

    try {
      // Provocamos un fallo controlado al generar el JWT.
      delete process.env.JWT_SECRET;

      await assert.rejects(
        rotateSession(session.refreshToken),
        /JWT_SECRET no está configurado correctamente/,
      );
    } finally {
      // Restauramos siempre la configuración original.
      if (originalSecret === undefined) {
        delete process.env.JWT_SECRET;
      } else {
        process.env.JWT_SECRET = originalSecret;
      }
    }

    // La sesión original debe continuar activa.
    const originalSession = await UserSession.findByPk(session.sessionId);

    assert.ok(originalSession);
    assert.equal(originalSession.revoked_at, null);

    // La sesión nueva no debe haberse guardado.
    const totalSessions = await UserSession.count({
      where: {
        user_id: user.id,
      },
    });

    assert.equal(totalSessions, 1);

    // El JWT original debe seguir funcionando.
    const response = await request(app)
      .get("/api/auth/me")
      .set("Cookie", `${AUTH_COOKIE_NAME}=${session.accessToken}`);

    assert.equal(response.status, 200);
    assert.equal(response.body.user.id, user.id);
  });
});
