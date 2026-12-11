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
