import { test, after } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { LOCAL_TEST_DATABASE_URL } from "./helpers/test-database-urls.js";

process.env.NODE_ENV = "test";
process.env.DATABASE_URL = LOCAL_TEST_DATABASE_URL;
process.env.JWT_SECRET = "test-secret-with-at-least-32-characters";

const { requireAuth } = await import("../src/middlewares/auth.middleware.ts");

const { requireRole } =
  await import("../src/middlewares/authorize.middleware.ts");

const { User, UserSession } = await import("../src/models/associations.js");

const { sequelize } = await import("../src/config/database.js");

const { AUTH_COOKIE_NAME } = await import("../src/services/auth.service.js");

const USER_ID = "2f5e3d8e-6b28-4c3a-a61c-5fd5fa9e7d25";
const SESSION_ID = "8a34c3bc-7c21-4c98-a4e1-1f93cb08c2d7";

// Cerramos Sequelize al finalizar las pruebas.
after(() => sequelize.close());

// Simulamos una respuesta de Express.
const response = () => ({
  statusCode: null,
  body: null,

  status(code) {
    this.statusCode = code;
    return this;
  },

  json(body) {
    this.body = body;
    return this;
  },
});

// Generamos JWT específicos para las pruebas.
const createToken = (
  payload = {
    sub: USER_ID,
    sid: SESSION_ID,
  },
  expiresIn = 900,
) =>
  jwt.sign(payload, process.env.JWT_SECRET, {
    algorithm: "HS256",
    issuer: "trainflow-api",
    audience: "trainflow-web",
    expiresIn,
  });

// Simulamos una petición con cookie de autenticación.
const request = (token) => ({
  headers: token ? { cookie: `${AUTH_COOKIE_NAME}=${token}` } : {},
});

// 1. Petición sin autenticación.
test("requireAuth rechaza peticiones sin token", async () => {
  const req = request();
  const res = response();

  await requireAuth(req, res, () => {
    assert.fail("No debería continuar");
  });

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.message, "Autenticación requerida.");
});

// 2. Token inválido.
test("requireAuth rechaza un JWT inválido", async () => {
  const req = request("token-invalido");
  const res = response();

  await requireAuth(req, res, () => {
    assert.fail("No debería continuar");
  });

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.message, "Token de acceso no válido o expirado.");
});

// 3. Token caducado.
test("requireAuth rechaza un JWT caducado", async () => {
  const token = createToken({ sub: USER_ID, sid: SESSION_ID }, -60);

  const req = request(token);
  const res = response();

  await requireAuth(req, res, () => {
    assert.fail("No debería continuar");
  });

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.message, "Token de acceso no válido o expirado.");
});

// 4. Token sin identificador de sesión.
test("requireAuth rechaza un JWT sin sid", async () => {
  const token = createToken({ sub: USER_ID });
  const req = request(token);
  const res = response();

  await requireAuth(req, res, () => {
    assert.fail("No debería continuar");
  });

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.message, "Token de acceso no válido.");
});

// 5. Token con identificador de sesión incorrecto.
test("requireAuth rechaza un sid con formato incorrecto", async () => {
  const token = createToken({
    sub: USER_ID,
    sid: "sesion-invalida",
  });

  const req = request(token);
  const res = response();

  await requireAuth(req, res, () => {
    assert.fail("No debería continuar");
  });

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.message, "Token de acceso no válido.");
});
// Simulamos una sesión válida de Sequelize.
const validSession = () => ({
  get: (attribute) =>
    ({
      id: SESSION_ID,
    })[attribute],
});

// Simulamos un usuario activo de Sequelize.
const validUser = (overrides = {}) => ({
  get: (attribute) =>
    ({
      id: USER_ID,
      username: "ErikFit",
      role: "user",
      subscription_type: "free",
      is_active: true,
      ...overrides,
    })[attribute],
});

// 6. Sesión no válida.
test("requireAuth rechaza una sesión no válida o revocada", async (t) => {
  const sessionMock = t.mock.method(UserSession, "findOne", async () => null);

  const userMock = t.mock.method(User, "findByPk", async () => validUser());

  const req = request(createToken());
  const res = response();

  await requireAuth(req, res, () => {
    assert.fail("No debería continuar");
  });

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.message, "Sesión no válida.");
  assert.equal(sessionMock.mock.callCount(), 1);
  assert.equal(userMock.mock.callCount(), 0);

  const query = sessionMock.mock.calls[0].arguments[0];

  assert.equal(query.where.id, SESSION_ID);
  assert.equal(query.where.user_id, USER_ID);
  assert.equal(query.where.revoked_at, null);
});

// 7. Usuario inexistente.
test("requireAuth rechaza un usuario inexistente", async (t) => {
  t.mock.method(UserSession, "findOne", async () => validSession());
  t.mock.method(User, "findByPk", async () => null);

  const req = request(createToken());
  const res = response();

  await requireAuth(req, res, () => {
    assert.fail("No debería continuar");
  });

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.message, "Usuario no disponible.");
});

// 8. Usuario desactivado.
test("requireAuth rechaza un usuario desactivado", async (t) => {
  t.mock.method(UserSession, "findOne", async () => validSession());

  t.mock.method(User, "findByPk", async () => validUser({ is_active: false }));

  const req = request(createToken());
  const res = response();

  await requireAuth(req, res, () => {
    assert.fail("No debería continuar");
  });

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.message, "Usuario no disponible.");
});

// 9. Usuario y sesión válidos.
test("requireAuth permite el acceso con usuario y sesión válidos", async (t) => {
  t.mock.method(UserSession, "findOne", async () => validSession());
  t.mock.method(User, "findByPk", async () => validUser());

  const req = request(createToken());
  const res = response();
  let continued = false;

  await requireAuth(req, res, () => {
    continued = true;
  });

  assert.equal(continued, true);
  assert.equal(res.statusCode, null);

  assert.deepEqual(req.user, {
    id: USER_ID,
    username: "ErikFit",
    role: "user",
    subscription_type: "free",
    sessionId: SESSION_ID,
  });
});

// 10. Los permisos actuales prevalecen sobre los del JWT.
test("requireAuth utiliza el rol actual del usuario y no el del JWT", async (t) => {
  t.mock.method(UserSession, "findOne", async () => validSession());
  t.mock.method(User, "findByPk", async () => validUser());

  const token = createToken({
    sub: USER_ID,
    sid: SESSION_ID,
    role: "admin",
  });

  const req = request(token);
  const res = response();
  let continued = false;

  await requireAuth(req, res, () => {
    continued = true;
  });

  assert.equal(continued, true);
  assert.equal(req.user.role, "user");
});
// 11. Acceso sin autenticación.
test("requireRole rechaza una petición sin usuario autenticado", () => {
  const req = {};
  const res = response();

  requireRole("admin")(req, res, () => {
    assert.fail("No debería continuar");
  });

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.message, "Autenticación requerida.");
});

// 12. Usuario Free sin permisos administrativos.
test("requireRole rechaza un usuario free en una ruta de administrador", () => {
  const req = {
    user: {
      role: "user",
      subscription_type: "free",
    },
  };

  const res = response();

  requireRole("admin")(req, res, () => {
    assert.fail("No debería continuar");
  });

  assert.equal(res.statusCode, 403);
  assert.equal(
    res.body.message,
    "No tienes permisos para realizar esta operación.",
  );
});

// 13. Usuario Premium sin permisos administrativos.
test("requireRole rechaza un usuario premium en una ruta de administrador", () => {
  const req = {
    user: {
      role: "user",
      subscription_type: "premium",
    },
  };

  const res = response();

  requireRole("admin")(req, res, () => {
    assert.fail("No debería continuar");
  });

  assert.equal(res.statusCode, 403);
});

// 14. Administrador autorizado.
test("requireRole permite el acceso a un administrador", () => {
  const req = {
    user: {
      role: "admin",
      subscription_type: "free",
    },
  };

  const res = response();
  let continued = false;

  requireRole("admin")(req, res, () => {
    continued = true;
  });

  assert.equal(continued, true);
  assert.equal(res.statusCode, null);
});

// 15. Ruta compartida entre usuarios y administradores.
test("requireRole permite el acceso a varios roles autorizados", () => {
  for (const role of ["user", "admin"]) {
    const req = {
      user: {
        role,
        subscription_type: "free",
      },
    };

    const res = response();
    let continued = false;

    requireRole("user", "admin")(req, res, () => {
      continued = true;
    });

    assert.equal(continued, true);
    assert.equal(res.statusCode, null);
  }
});

// Comprobamos la identidad esperada por el cliente.
test("requireAuth rechaza una identidad esperada diferente", async (t) => {
  t.mock.method(UserSession, "findOne", async () => validSession());
  t.mock.method(User, "findByPk", async () => validUser());

  const req = request(createToken());

  req.headers["x-expected-user-id"] =
    "11111111-1111-4111-8111-111111111111";

  const res = response();

  await requireAuth(req, res, () => {
    assert.fail("No debe ejecutar el controlador de otra cuenta");
  });

  assert.equal(res.statusCode, 409);
  assert.equal(res.body.code, "SESSION_IDENTITY_CHANGED");
  assert.equal(req.user, undefined);
});

test("requireAuth acepta la identidad esperada correcta", async (t) => {
  t.mock.method(UserSession, "findOne", async () => validSession());
  t.mock.method(User, "findByPk", async () => validUser());

  const req = request(createToken());
  req.headers["x-expected-user-id"] = USER_ID;

  const res = response();
  let continued = false;

  await requireAuth(req, res, () => {
    continued = true;
  });

  assert.equal(continued, true);
  assert.equal(req.user.id, USER_ID);
});

test("requireAuth rechaza una cabecera de identidad multiple", async (t) => {
  t.mock.method(UserSession, "findOne", async () => validSession());
  t.mock.method(User, "findByPk", async () => validUser());

  const req = request(createToken());
  req.headers["x-expected-user-id"] = [USER_ID, USER_ID];

  const res = response();

  await requireAuth(req, res, () => {
    assert.fail("No debe aceptar una identidad ambigua");
  });

  assert.equal(res.statusCode, 409);
  assert.equal(res.body.code, "SESSION_IDENTITY_CHANGED");
});
