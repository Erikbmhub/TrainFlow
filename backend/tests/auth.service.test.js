import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { LOCAL_TEST_DATABASE_URL } from "./helpers/test-database-urls.js";

process.env.DATABASE_URL = LOCAL_TEST_DATABASE_URL;
process.env.JWT_SECRET = "test-secret-with-at-least-32-characters";

const { createAccessToken, hashPassword, verifyPassword } =
  await import("../src/services/auth.service.js");

// Comprobamos el cifrado de contraseñas.
test("hashPassword utiliza un hash Argon2id y no conserva la contraseña", async () => {
  const password = "correct-horse-battery-staple";
  const hash = await hashPassword(password);

  assert.notEqual(hash, password);
  assert.match(hash, /^\$argon2id\$/);
  assert.equal(await verifyPassword(hash, password), true);
  assert.equal(await verifyPassword(hash, "otra-contraseña"), false);
});

// Comprobamos la vinculación del JWT con el usuario y la sesión.
test("createAccessToken genera un JWT vinculado al usuario y a la sesión", () => {
  const userId = "2f5e3d8e-6b28-4c3a-a61c-5fd5fa9e7d25";
  const sessionId = "8a34c3bc-7c21-4c98-a4e1-1f93cb08c2d7";

  const token = createAccessToken(
    {
      id: userId,
      username: "ErikFit",
      role: "user",
    },
    sessionId,
  );

  const payload = jwt.verify(token, process.env.JWT_SECRET, {
    algorithms: ["HS256"],
    issuer: "trainflow-api",
    audience: "trainflow-web",
  });

  assert.equal(payload.sub, userId);
  assert.equal(payload.sid, sessionId);
  assert.equal(payload.username, "ErikFit");
  assert.equal(payload.role, "user");
  assert.equal(typeof payload.exp, "number");
  assert.equal(typeof payload.iat, "number");

  // Verificamos los 15 minutos de duración.
  assert.equal(payload.exp - payload.iat, 900);

  // Verificamos que no contiene información sensible.
  assert.equal(payload.google_id, undefined);
  assert.equal(payload.password_hash, undefined);
  assert.equal(payload.password, undefined);
  assert.equal(payload.refreshToken, undefined);
});
