import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import argon2 from "argon2";
import { col, fn, where } from "sequelize";
import { createHash, randomUUID } from "node:crypto";
import { LOCAL_TEST_DATABASE_URL } from "./helpers/test-database-urls.js";

process.env.DATABASE_URL = LOCAL_TEST_DATABASE_URL;
process.env.JWT_SECRET = "test-secret-with-at-least-32-characters";

const { createAccessToken, hashPassword, login, register, verifyPassword } =
  await import("../src/services/auth.service.js");
const { sequelize } = await import("../src/config/database.js");
const { User, SessionFamily, UserSession } = await import("../src/models/associations.js");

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

const registration = {
  username: "TestFit",
  email: "fit@example.test",
  password: randomUUID(),
};

// Simulamos la transacción administrada, no la persistencia ni el rollback real.
function mockEmission(t, failure, confirm = async () => {}) {
  const steps = [];
  let transaction;
  const rows = {};
  const error = new Error("Fallo controlado de emisión");
  function step(name) {
    steps.push(name);
    if (failure === name) throw error;
  }

  t.mock.method(sequelize, "transaction", async (callback) => {
    step("begin");
    transaction = {};
    const result = await callback(transaction);
    step("commit");
    await confirm();
    return result;
  });

  for (const [name, model] of Object.entries({
    user: User, family: SessionFamily, generation: UserSession,
  })) {
    t.mock.method(model, "create", async (values, options) => {
      assert.equal(options.transaction, transaction);
      step(name);
      rows[name] = model.build(values);
      return rows[name];
    });
  }

  const sign = jwt.sign;
  t.mock.method(jwt, "sign", (...args) => {
    step("sign");
    return sign(...args);
  });
  return { steps, rows, error };
}

const order = ["begin", "user", "family", "generation", "sign", "commit"];

test("register crea una familia y una generación activas del mismo usuario y firma su sid", async (t) => {
  const { steps, rows } = mockEmission(t);
  const metadata = { userAgent: "Test", ipAddress: "127.0.0.1" };
  const result = await register(registration, metadata);
  assert.deepEqual(steps, order);
  const { user, family, generation } = rows;
  assert.ok(user.id && family.id && generation.id);
  assert.equal(family.user_id, user.id);
  assert.equal(generation.user_id, user.id);
  assert.equal(generation.family_id, family.id);
  assert.equal(family.revoked_at, null);
  assert.equal(generation.revoked_at, null);
  assert.equal(generation.revocation_reason ?? null, null);
  assert.ok(generation.expires_at > new Date());
  assert.equal(generation.user_agent, metadata.userAgent);
  assert.equal(generation.ip_address, metadata.ipAddress);
  assert.equal(generation.token_hash, createHash("sha256").update(result.refreshToken).digest("hex"));
  assert.ok(result.csrfToken && result.csrfToken !== result.refreshToken);
  assert.equal(result.sessionId, generation.id);
  const payload = jwt.verify(result.accessToken, process.env.JWT_SECRET);
  assert.equal(payload.sid, generation.id);
  assert.equal(payload.sub, user.id);
  assert.equal(payload.family_id, undefined);
  const expected = user.toJSON();
  delete expected.password_hash;
  delete expected.google_id;
  assert.deepEqual(result.user, expected);
  assert.equal(result.user.family_id, undefined);
  assert.deepEqual(Object.keys(result).sort(), ["accessToken", "csrfToken", "refreshToken", "sessionId", "user"]);
});

test("register no entrega credenciales mientras la confirmación está pendiente", async (t) => {
  const pending = Promise.withResolvers();
  const started = Promise.withResolvers();
  mockEmission(t, undefined, () => {
    started.resolve();
    return pending.promise;
  });
  const result = register(registration);
  const first = await Promise.race([
    result.then(() => "entregado"),
    started.promise.then(() => new Promise((resolve) => setImmediate(resolve, "pendiente"))),
  ]);
  pending.resolve();
  assert.equal(first, "pendiente");
  assert.ok((await result).accessToken);
});

for (const [failure, label] of Object.entries({
  family: "creación de familia",
  generation: "creación de generación",
  sign: "firma JWT",
  commit: "confirmación incierta",
})) {
  test(`register rechaza sin entregar credenciales ni reintentar: ${label}`, async (t) => {
    const { steps, error } = mockEmission(t, failure);
    await assert.rejects(register(registration), (reason) => reason === error);
    assert.deepEqual(steps, order.slice(0, order.indexOf(failure) + 1));
  });
}

const credentials = { identifier: " TestFIT ", password: registration.password };
const loginOrder = ["lookup", "verify", "begin", "family", "generation", "sign", "commit"];
const passwordHash = await hashPassword(credentials.password);

function mockLogin(t, { failure, confirm, missing, inactive } = {}) {
  const emission = mockEmission(t, failure, confirm);
  const user = User.build({
    username: registration.username,
    email: registration.email,
    password_hash: passwordHash,
    is_active: !inactive,
    role: "user",
    subscription_type: "free",
  });
  const queries = [];
  t.mock.method(User, "scope", (scope) => {
    assert.equal(scope, "withPassword");
    return {
      async findOne(options) {
        emission.steps.push("lookup");
        queries.push(options.where);
        return missing ? null : user;
      },
    };
  });
  const verify = argon2.verify;
  t.mock.method(argon2, "verify", async (...args) => {
    const valid = await verify(...args);
    emission.steps.push("verify");
    return valid;
  });
  return { ...emission, user, queries };
}

for (const [kind, identifier, condition] of [
  ["username", credentials.identifier, where(fn("LOWER", col("username")), "testfit")],
  ["email", " FIT@Example.Test ", { email: registration.email }],
]) {
  test(`login mediante ${kind} normalizado emite una sesión del propietario`, async (t) => {
    const { steps, rows, user, queries } = mockLogin(t);
    const metadata = { userAgent: "Test", ipAddress: "127.0.0.1" };
    const result = await login({ ...credentials, identifier }, metadata);
    assert.deepEqual(queries, [condition]);
    assert.deepEqual(steps, loginOrder);
    const { family, generation } = rows;
    assert.ok(user.id && family.id && generation.id);
    assert.equal(family.user_id, user.id);
    assert.equal(generation.user_id, user.id);
    assert.equal(generation.family_id, family.id);
    assert.equal(family.revoked_at, null);
    assert.equal(generation.revoked_at, null);
    assert.equal(generation.user_agent, metadata.userAgent);
    assert.equal(generation.ip_address, metadata.ipAddress);
    assert.equal(generation.token_hash, createHash("sha256").update(result.refreshToken).digest("hex"));
    assert.ok(result.csrfToken && result.csrfToken !== result.refreshToken);
    const payload = jwt.verify(result.accessToken, process.env.JWT_SECRET);
    assert.equal(payload.sid, generation.id);
    assert.equal(result.sessionId, generation.id);
    assert.equal(payload.sub, user.id);
    assert.equal(payload.family_id, undefined);
    const expected = user.toJSON();
    delete expected.password_hash;
    delete expected.google_id;
    assert.deepEqual(result.user, expected);
    assert.equal(result.user.family_id, undefined);
    assert.equal(result.family_id, undefined);
  });
}

for (const [reason, options] of [
  ["contraseña incorrecta", { wrong: true }],
  ["usuario inexistente", { missing: true }],
  ["usuario inactivo", { inactive: true }],
]) {
  test(`login sin escrituras: ${reason}`, async (t) => {
    const { steps } = mockLogin(t, options);
    const input = options.wrong ? { ...credentials, password: randomUUID() } : credentials;
    await assert.rejects(login(input), {
      code: "INVALID_CREDENTIALS", message: "Credenciales no válidas.",
    });
    assert.deepEqual(steps, options.wrong ? ["lookup", "verify"] : ["lookup"]);
  });
}

test("dos logins crean familias y generaciones distintas sin revocar las anteriores", async (t) => {
  const { steps, rows } = mockLogin(t);
  for (const model of [SessionFamily, UserSession]) {
    t.mock.method(model, "update", () => assert.fail("Revocación inesperada"));
  }
  await login(credentials);
  const { family, generation } = rows;
  await login(credentials);
  assert.deepEqual(steps, [...loginOrder, ...loginOrder]);
  assert.notEqual(family.id, rows.family.id);
  assert.notEqual(generation.id, rows.generation.id);
  assert.equal(family.user_id, rows.family.user_id);
  assert.equal(rows.generation.family_id, rows.family.id);
  assert.equal(family.revoked_at, null);
  assert.equal(generation.revoked_at, null);
});

test("login espera la confirmación antes de entregar las credenciales", async (t) => {
  const started = Promise.withResolvers();
  const pending = Promise.withResolvers();
  mockLogin(t, { confirm: () => {
    started.resolve();
    return pending.promise;
  } });
  const result = login(credentials);
  const first = await Promise.race([
    result.then(() => "entregado"),
    started.promise.then(() => new Promise((resolve) => setImmediate(resolve, "pendiente"))),
  ]);
  pending.resolve();
  assert.equal(first, "pendiente");
  assert.ok((await result).accessToken);
});

for (const failure of ["family", "generation", "sign", "commit"]) {
  test(`login propaga el fallo sin entregar credenciales ni reintentar: ${failure}`, async (t) => {
    const { steps, error } = mockLogin(t, { failure });
    await assert.rejects(login(credentials), (reason) => reason === error);
    assert.deepEqual(steps, loginOrder.slice(0, loginOrder.indexOf(failure) + 1));
  });
}
