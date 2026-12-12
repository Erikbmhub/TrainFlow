import { test, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";

process.env.NODE_ENV = "test";
process.env.DATABASE_URL =
  "postgresql://test:test@127.0.0.1:5432/trainflow_test";
process.env.JWT_SECRET = "test-secret-with-at-least-32-characters";

const { default: app } = await import("../src/app.js");
const { sequelize } = await import("../src/config/database.js");

after(async () => {
  await sequelize.close();
});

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

  const updateMock = t.mock.method(UserSession, "update", async () => {
    throw new Error("Información interna confidencial de prueba");
  });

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

  assert.equal(updateMock.mock.callCount(), 1);
  assert.equal(logMock.mock.callCount(), 1);

  assert.deepEqual(logMock.mock.calls[0].arguments, [
    "[AUTH] Error interno durante el logout.",
  ]);
});
