import { test, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";
import { LOCAL_TEST_DATABASE_URL } from "./helpers/test-database-urls.js";

process.env.NODE_ENV = "test";
process.env.DATABASE_URL = LOCAL_TEST_DATABASE_URL;
process.env.JWT_SECRET = "test-secret-with-at-least-32-characters";

const { default: app } = await import("../src/app.js");
const { sequelize } = await import("../src/config/database.js");

after(() => sequelize.close());

for (const failure of ["firma", "confirmación incierta"]) {
  test(`POST /api/auth/login - fallo de ${failure} no establece ni elimina cookies`, async (t) => {
    const { User, SessionFamily, UserSession } = await import("../src/models/associations.js");
    const { hashPassword } = await import("../src/services/auth.service.js");
    const password = randomUUID().slice(0, 16);
    const user = User.build({
      username: "TestFit", is_active: true, password_hash: await hashPassword(password),
    });
    t.mock.method(User, "scope", () => ({ findOne: async () => user }));
    for (const model of [SessionFamily, UserSession]) {
      t.mock.method(model, "create", async (values) => model.build(values));
    }

    const error = new Error("Fallo simulado");
    const sign = jwt.sign;
    const signing = t.mock.method(jwt, "sign", (...args) => {
      if (failure === "firma") throw error;
      return sign(...args);
    });
    let confirmations = 0;
    const transaction = t.mock.method(sequelize, "transaction", async (callback) => {
      await callback({});
      confirmations++;
      throw error;
    });
    const log = t.mock.method(console, "error", () => {});
    const response = await request(app)
      .post("/api/auth/login")
      .send({ identifier: user.username, password });

    assert.equal(transaction.mock.callCount(), 1);
    assert.equal(signing.mock.callCount(), 1);
    assert.equal(confirmations, failure === "firma" ? 0 : 1);
    assert.equal(response.status, 500);
    assert.deepEqual(response.body, { message: "No se pudo iniciar sesión." });
    assert.equal(response.headers["set-cookie"], undefined);
    assert.deepEqual(log.mock.calls.map((call) => call.arguments), [
      ["[AUTH] Error interno durante el login."],
    ]);
  });
}

test("POST /api/auth/register - Rechaza datos incompletos", async () => {
  const response = await request(app).post("/api/auth/register").send({
    username: "ab",
    email: "correo-no-válido",
    password: "corta",
  });

  assert.equal(response.status, 400);
  assert.equal(response.body.message, "Los datos enviados no son válidos.");
  assert.equal(response.headers["set-cookie"], undefined);
});

test("POST /api/auth/login - Rechaza credenciales con formato inválido", async () => {
  const response = await request(app).post("/api/auth/login").send({
    email: "correo-no-válido",
    password: "",
  });

  assert.equal(response.status, 400);
  assert.equal(response.body.message, "Los datos enviados no son válidos.");
});

test("POST /api/auth/register - Rechaza tipos de datos incorrectos", async () => {
  const response = await request(app)
    .post("/api/auth/register")
    .send({
      username: 123,
      email: [],
      password: ["Abcdef12"],
    });

  assert.equal(response.status, 400);

  assert.deepEqual(response.body.errors.map(({ path }) => path).sort(), [
    "email",
    "password",
    "username",
  ]);

  assert.equal(response.headers["set-cookie"], undefined);
});

test("POST /api/auth/register - No expone la contraseña en errores", async () => {
  const password = "Clave con espacios";

  const response = await request(app).post("/api/auth/register").send({
    username: "Erik_2026",
    email: "erik@example.com",
    password,
  });

  assert.equal(response.status, 400);
  assert.equal(JSON.stringify(response.body).includes(password), false);

  assert.equal(response.headers["set-cookie"], undefined);
});

test("POST /api/auth/login - Rechaza una contraseña de tipo array", async () => {
  const response = await request(app)
    .post("/api/auth/login")
    .send({
      email: "erik@example.com",
      password: ["Abcdef12"],
    });

  assert.equal(response.status, 400);

  assert.ok(response.body.errors.some(({ path }) => path === "password"));

  assert.equal(response.headers["set-cookie"], undefined);
});

test("POST /api/auth/register - Bloquea el exceso de intentos", async () => {
  let response;

  for (let attempt = 0; attempt < 6; attempt++) {
    response = await request(app).post("/api/auth/register").send({
      username: "ab",
      email: "correo-invalido",
      password: "corta",
    });

    if (response.status === 429) {
      break;
    }

    assert.equal(response.status, 400);
  }

  assert.equal(response.status, 429);

  assert.equal(
    response.body.message,
    "Demasiados intentos de registro. Inténtalo más tarde.",
  );

  assert.equal(response.headers["set-cookie"], undefined);
});
test("POST /api/auth/logout - Controla errores internos sin exponer información sensible", async (t) => {
  const { UserSession } = await import("../src/models/associations.js");

  const transactionMock = t.mock.method(
    sequelize,
    "transaction",
    async (options, callback) => {
      assert.equal(options.isolationLevel, "READ COMMITTED");
      return callback({ LOCK: { UPDATE: "UPDATE" } });
    },
  );

  const findMock = t.mock.method(
    UserSession,
    "findOne",
    async () => {
      throw new Error("Información interna confidencial de prueba");
    },
  );

  const logMock = t.mock.method(console, "error", () => {});

  const response = await request(app)
    .post("/api/auth/logout")
    .set(
      "Cookie",
      "trainflow_refresh=refresh-de-prueba; trainflow_csrf=csrf-de-prueba",
    )
    .set("x-csrf-token", "csrf-de-prueba");

  assert.equal(response.status, 500);

  assert.deepEqual(response.body, {
    message: "No se pudo cerrar la sesión.",
  });

  assert.equal(response.headers["set-cookie"], undefined);

  assert.equal(transactionMock.mock.callCount(), 1);
  assert.equal(findMock.mock.callCount(), 1);
  assert.equal(logMock.mock.callCount(), 1);

  assert.deepEqual(logMock.mock.calls[0].arguments, [
    "[AUTH] Error interno durante el logout.",
  ]);
});

// ========================================
// IDENTIDAD ESPERADA DE SESION
// ========================================

const SESSION_OWNER_ID =
  "2f5e3d8e-6b28-4c3a-a61c-5fd5fa9e7d25";

const OTHER_USER_ID =
  "11111111-1111-4111-8111-111111111111";

const TEST_SESSION_ID =
  "8a34c3bc-7c21-4c98-a4e1-1f93cb08c2d7";

async function mockSessionOperations(t) {
  const { User, UserSession, SessionFamily } =
    await import("../src/models/associations.js");

  const transaction = {
    LOCK: { UPDATE: "UPDATE" },
  };

  const transactionMock = t.mock.method(
    sequelize,
    "transaction",
    async (...args) => args.at(-1)(transaction),
  );

  const session = {
    id: TEST_SESSION_ID,
    user_id: SESSION_OWNER_ID,
    family_id: randomUUID(),
    revoked_at: null,
    get(key) {
      assert.equal(key, "logout_eligible");
      return true;
    },
  };

  const updateMock = t.mock.method(UserSession, "update", async () => [1]);
  const familyUpdateMock = t.mock.method(SessionFamily, "update", async () => [1]);
  t.mock.method(SessionFamily, "findOne", async () => ({
    id: session.family_id, user_id: session.user_id, revoked_at: null,
  }));

  const user = {
    id: SESSION_OWNER_ID,
    username: "ErikFit",
    role: "user",
    subscription_type: "free",
    is_active: true,
    toJSON() {
      return {
        id: this.id,
        username: this.username,
        role: this.role,
        subscription_type: this.subscription_type,
      };
    },
  };

  const findMock = t.mock.method(
    UserSession,
    "findOne",
    async () => session,
  );

  t.mock.method(
    User,
    "findByPk",
    async () => user,
  );

  const createMock = t.mock.method(
    UserSession,
    "create",
    async () => ({
      id: "22222222-2222-4222-8222-222222222222",
    }),
  );

  return {
    session,
    transactionMock,
    updateMock,
    familyUpdateMock,
    findMock,
    createMock,
  };
}

// Construimos una petición con cookies simuladas.
function sessionRequest(endpoint, expectedUserId) {
  return request(app)
    .post(endpoint)
    .set(
      "Cookie",
      "trainflow_refresh=refresh-de-prueba; trainflow_csrf=csrf-de-prueba",
    )
    .set("x-csrf-token", "csrf-de-prueba")
    .set("x-expected-user-id", expectedUserId);
}

// 1. Refresh con identidad incorrecta.
test("Refresh rechaza la identidad de otra cuenta sin rotar la sesión", async (t) => {
  const mocks = await mockSessionOperations(t);

  const response = await sessionRequest(
    "/api/auth/refresh",
    OTHER_USER_ID,
  );

  assert.equal(response.status, 409);
  assert.equal(response.body.code, "SESSION_IDENTITY_CHANGED");
  assert.equal(response.headers["set-cookie"], undefined);

  assert.equal(mocks.transactionMock.mock.callCount(), 1);
  assert.equal(mocks.updateMock.mock.callCount(), 0);
  assert.equal(mocks.createMock.mock.callCount(), 0);
});

// 2. Logout con identidad incorrecta.
test("Logout rechaza la identidad de otra cuenta sin revocar la sesión", async (t) => {
  const mocks = await mockSessionOperations(t);
  mocks.session.get = () => assert.fail("La identidad precede a la elegibilidad");

  const response = await sessionRequest(
    "/api/auth/logout",
    OTHER_USER_ID,
  );

  assert.equal(response.status, 409);
  assert.equal(response.body.code, "SESSION_IDENTITY_CHANGED");
  assert.equal(response.headers["set-cookie"], undefined);

  assert.equal(mocks.transactionMock.mock.callCount(), 1);
  assert.equal(mocks.updateMock.mock.callCount(), 0);
  assert.equal(mocks.familyUpdateMock.mock.callCount(), 0);
  assert.equal(mocks.createMock.mock.callCount(), 0);
});

// 3. Refresh con identidad correcta.
test("Refresh permite renovar la sesión del usuario esperado", async (t) => {
  const mocks = await mockSessionOperations(t);

  const response = await sessionRequest(
    "/api/auth/refresh",
    SESSION_OWNER_ID,
  );

  assert.equal(response.status, 200);
  assert.equal(response.body.user.id, SESSION_OWNER_ID);
  assert.equal(response.headers["set-cookie"].length, 3);

  assert.equal(mocks.transactionMock.mock.callCount(), 1);
  assert.equal(mocks.updateMock.mock.callCount(), 1);
  assert.equal(mocks.createMock.mock.callCount(), 1);
});

test("Refresh caducado al consumir devuelve 401 sin cookies ni sucesora", async (t) => {
  const mocks = await mockSessionOperations(t);
  mocks.updateMock.mock.mockImplementation(async () => [0]);
  const response = await sessionRequest("/api/auth/refresh", SESSION_OWNER_ID);
  assert.equal(response.status, 401);
  assert.equal(response.headers["set-cookie"], undefined);
  assert.equal(mocks.updateMock.mock.callCount(), 1);
  assert.equal(mocks.createMock.mock.callCount(), 0);
});

test("Refresh con confirmación incierta devuelve 500 sin cookies ni reintento", async (t) => {
  const mocks = await mockSessionOperations(t);
  mocks.transactionMock.mock.mockImplementation(async (_, callback) => {
    await callback({ LOCK: { UPDATE: "UPDATE" } });
    throw new Error("Confirmación perdida");
  });
  const response = await sessionRequest("/api/auth/refresh", SESSION_OWNER_ID);
  assert.equal(response.status, 500);
  assert.equal(response.headers["set-cookie"], undefined);
  assert.deepEqual(Object.keys(response.body), ["message"]);
  assert.equal(mocks.transactionMock.mock.callCount(), 1);
  assert.equal(mocks.updateMock.mock.callCount(), 1);
  assert.equal(mocks.createMock.mock.callCount(), 1);
});

// 4. Logout con identidad correcta.
test("Logout permite revocar la sesión del usuario esperado", async (t) => {
  const mocks = await mockSessionOperations(t);

  const response = await sessionRequest(
    "/api/auth/logout",
    SESSION_OWNER_ID,
  );

  assert.equal(response.status, 204);
  assertLogoutCookies(response);
  assert.equal(mocks.transactionMock.mock.callCount(), 1);
  assert.equal(mocks.updateMock.mock.callCount(), 1);
  assert.equal(mocks.familyUpdateMock.mock.callCount(), 1);
  assert.equal(mocks.createMock.mock.callCount(), 0);
});

function assertLogoutCookies(response) {
  const cookies = response.headers["set-cookie"];
  assert.deepEqual(cookies.map((cookie) => cookie.split("=")[0]).sort(),
    ["trainflow_access", "trainflow_csrf", "trainflow_refresh"]);
  for (const cookie of cookies) {
    assert.match(cookie, /^[^=]+=;/);
    assert.match(cookie, /; Path=\/(?:;|$)/);
    assert.match(cookie, /; Expires=Thu, 01 Jan 1970 00:00:00 GMT(?:;|$)/);
  }
  assert.equal(response.text, "");
}

for (const state of ["ausente", "desconocido", "caducado", "histórico"]) {
  test("Logout acepta cierre local y expira cookies: " + state, async (t) => {
    const mocks = await mockSessionOperations(t);
    if (state === "desconocido") mocks.findMock.mock.mockImplementation(async () => null);
    if (state === "caducado") mocks.findMock.mock.mockImplementation(async () => ({
      user_id: SESSION_OWNER_ID, get: () => false,
    }));
    if (state === "histórico") {
      mocks.session.revoked_at = new Date(0);
      mocks.session.revocation_reason = "historical";
    }
    const response = await (state === "ausente"
      ? request(app).post("/api/auth/logout")
        .set("Cookie", "trainflow_csrf=csrf-de-prueba")
        .set("x-csrf-token", "csrf-de-prueba")
      : sessionRequest("/api/auth/logout", SESSION_OWNER_ID));
    assert.equal(response.status, 204);
    assertLogoutCookies(response);
    assert.equal(mocks.transactionMock.mock.callCount(), state === "ausente" ? 0 : 1);
    assert.equal(mocks.updateMock.mock.callCount(), 0);
    assert.equal(mocks.familyUpdateMock.mock.callCount(), 0);
  });
}

test("Logout con CSRF inválido conserva cookies y no abre transacción", async (t) => {
  const mocks = await mockSessionOperations(t);
  const response = await sessionRequest("/api/auth/logout", SESSION_OWNER_ID)
    .set("x-csrf-token", "incorrecto");
  assert.equal(response.status, 403);
  assert.equal(response.headers["set-cookie"], undefined);
  for (const operation of [mocks.transactionMock, mocks.findMock, mocks.updateMock, mocks.familyUpdateMock]) {
    assert.equal(operation.mock.callCount(), 0);
  }
});

test("Logout con confirmación incierta devuelve 500 sin cookies ni reintento", async (t) => {
  const mocks = await mockSessionOperations(t);
  mocks.transactionMock.mock.mockImplementation(async (_, callback) => {
    await callback({ LOCK: { UPDATE: "UPDATE" } });
    throw new Error("Confirmación perdida");
  });
  const log = t.mock.method(console, "error", () => {});
  const response = await sessionRequest("/api/auth/logout", SESSION_OWNER_ID);
  assert.equal(response.status, 500);
  assert.equal(response.headers["set-cookie"], undefined);
  assert.deepEqual(response.body, { message: "No se pudo cerrar la sesión." });
  assert.equal(mocks.transactionMock.mock.callCount(), 1);
  assert.equal(mocks.updateMock.mock.callCount(), 1);
  assert.equal(mocks.familyUpdateMock.mock.callCount(), 1);
  assert.equal(log.mock.callCount(), 1);
});
