import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";

process.env.DATABASE_URL =
  "postgresql://test:test@127.0.0.1:5432/trainflow_test";
process.env.JWT_SECRET = "test-secret-with-at-least-32-characters";

const {
  createAccessToken,
  hashPassword,
  verifyPassword,
} = await import("../src/services/auth.service.js");

test("hashPassword utiliza un hash Argon2id y no conserva la contraseña", async () => {
  const password = "correct-horse-battery-staple";
  const hash = await hashPassword(password);

  assert.notEqual(hash, password);
  assert.match(hash, /^\$argon2id\$/);
  assert.equal(await verifyPassword(hash, password), true);
  assert.equal(await verifyPassword(hash, "otra-contraseña"), false);
});

test("createAccessToken genera un JWT con identidad mínima y expiración", () => {
  const token = createAccessToken({
    id: "2f5e3d8e-6b28-4c3a-a61c-5fd5fa9e7d25",
    username: "ErikFit",
    role: "user",
  });
  const payload = jwt.verify(token, process.env.JWT_SECRET, {
    issuer: "trainflow-api",
    audience: "trainflow-web",
  });

  assert.equal(payload.sub, "2f5e3d8e-6b28-4c3a-a61c-5fd5fa9e7d25");
  assert.equal(payload.username, "ErikFit");
  assert.equal(payload.role, "user");
  assert.equal(typeof payload.exp, "number");
  assert.equal(payload.google_id, undefined);
  assert.equal(payload.password_hash, undefined);
});
