import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import argon2 from "argon2";
import { col, fn, literal, where, Op, Transaction } from "sequelize";
import { createHash, randomUUID } from "node:crypto";
import { LOCAL_TEST_DATABASE_URL } from "./helpers/test-database-urls.js";

process.env.DATABASE_URL = LOCAL_TEST_DATABASE_URL;
process.env.JWT_SECRET = "test-secret-with-at-least-32-characters";

const { createAccessToken, hashPassword, login, register, revokeSession, rotateSession, verifyPassword } =
  await import("../src/services/auth.service.js");
const { sequelize } = await import("../src/config/database.js");
const { User, SessionFamily, UserSession } = await import("../src/models/associations.js");

function mockLogout(t, { rotations = 0, afterWait, fail } = {}) {
  const token = "refresh-sintético";
  const hash = createHash("sha256").update(token).digest("hex");
  const tx = { LOCK: { UPDATE: "UPDATE" } };
  const clock = { now: 100 };
  const steps = [];
  const failure = new Error("Fallo de logout simulado");
  const family = { id: randomUUID(), user_id: randomUUID(), revoked_at: null };
  const independent = { ...family, id: randomUUID() };
  const generations = Array.from({ length: rotations + 1 }, (_, index) => ({
    id: randomUUID(), token_hash: index === 0 ? hash : randomUUID(),
    family_id: family.id, user_id: family.user_id, expires_at: 101,
    revoked_at: index < rotations ? 90 + index : null,
    revocation_reason: index < rotations ? "rotated" : null,
  }));
  const unrelated = { ...generations[0], id: randomUUID(), family_id: independent.id,
    revoked_at: null, revocation_reason: null };
  const families = [family, independent];
  const rows = [...generations, unrelated];
  const original = generations[0];
  const matches = (row, criteria) =>
    Object.entries(criteria).every(([key, value]) => row[key] === value);
  const step = (name) => {
    steps.push(name);
    if (fail === name) throw failure;
  };
  const writes = [];
  t.mock.method(sequelize, "transaction", async (options, callback) => {
    assert.equal(options.isolationLevel, "READ COMMITTED");
    step("begin");
    try {
      await callback(tx);
    } catch (error) {
      writes.length = 0;
      step("rollback");
      throw error;
    }
    // Simula un commit que pudo persistir, aunque el cliente no reciba confirmación.
    for (const write of writes.splice(0)) write();
    step("commit");
  });
  t.mock.method(UserSession, "findOne", async (options) => {
    assert.equal(options.transaction, tx);
    const row = rows.find((item) => matches(item, options.where));
    if (!options.lock) {
      step("lookup");
      assert.deepEqual(options.where, { token_hash: options.where.token_hash });
      assert.deepEqual(options.attributes, [
        "id", "family_id", "user_id", "csrf_bound",
        [literal('"expires_at" > statement_timestamp()'), "logout_eligible"],
      ]);
      if (!row) return null;
      const eligible = row.expires_at > clock.now;
      return { id: row.id, family_id: row.family_id, user_id: row.user_id, get(name) {
        assert.equal(name, "logout_eligible");
        return eligible;
      } };
    }
    step("generation");
    assert.equal(options.lock, tx.LOCK.UPDATE);
    assert.deepEqual(options.where, {
      id: original.id, token_hash: hash, family_id: family.id, user_id: family.user_id,
    });
    return row;
  });
  t.mock.method(SessionFamily, "findOne", async (options) => {
    step("family");
    assert.equal(options.transaction, tx);
    assert.equal(options.lock, tx.LOCK.UPDATE);
    assert.deepEqual(options.where, { id: family.id, user_id: family.user_id });
    afterWait?.({ original, clock });
    return families.find((item) => matches(item, options.where));
  });
  const timestamp = fn("GREATEST", fn("statement_timestamp"), col("created_at"), col("updated_at"));
  for (const [model, items, key, name] of [
    [UserSession, rows, "family_id", "close-generation"],
    [SessionFamily, families, "id", "close-family"],
  ]) {
    t.mock.method(model, "update", async (values, options) => {
      step(name);
      assert.deepEqual(options, {
        where: { [key]: family.id, user_id: family.user_id, revoked_at: null },
        transaction: tx, silent: true,
      });
      assert.deepEqual(values, {
        revoked_at: timestamp, updated_at: timestamp,
        ...(model === UserSession ? { revocation_reason: "logout" } : {}),
      });
      const selected = items.filter((row) => matches(row, options.where));
      writes.push(() => {
        for (const row of selected) {
          row.revoked_at = clock.now;
          if (model === UserSession) row.revocation_reason = "logout";
        }
      });
      return [selected.length];
    });
  }
  return { token, family, original, generations, independent, unrelated, steps, failure };
}

const logoutOrder = ["begin", "lookup", "family", "generation", "close-generation", "close-family", "commit"];

test("logout genera SQL con elegibilidad inicial, bloqueos y fechas en PostgreSQL", async (t) => {
  const ownerId = randomUUID();
  const family = SessionFamily.build({ id: randomUUID(), user_id: ownerId, revoked_at: null });
  const generation = UserSession.build({
    id: randomUUID(), family_id: family.id, user_id: ownerId, revoked_at: null,
  });
  generation.setDataValue("logout_eligible", true);
  const tx = new Transaction(sequelize, {});
  t.mock.method(sequelize, "transaction", async (_, callback) => callback(tx));
  const results = [generation, family, generation, 1, 1];
  const query = t.mock.method(sequelize, "query", async (_, options) => {
    assert.equal(options.transaction, tx);
    return results.shift();
  });
  await revokeSession("refresh-sintético", ownerId);
  assert.equal(results.length, 0);
  const [lookup, familyLock, generationLock, closeGeneration, closeFamily] =
    query.mock.calls.map(({ arguments: [query] }) => typeof query === "string" ? query : query.query);
  assert.match(lookup, /"expires_at" > statement_timestamp\(\) AS "logout_eligible"/);
  assert.doesNotMatch(lookup, /FOR UPDATE/);
  assert.match(familyLock, /FROM "session_families".*FOR UPDATE/);
  assert.match(generationLock, /FROM "user_sessions".*FOR UPDATE/);
  assert.doesNotMatch(generationLock, /expires_at.*>/);
  for (const sql of [closeGeneration, closeFamily]) {
    for (const field of ["revoked_at", "updated_at"]) {
      assert.ok(sql.includes(`"${field}"=GREATEST(statement_timestamp(), "created_at", "updated_at")`));
    }
    assert.match(sql, /WHERE .*"revoked_at" IS NULL/);
  }
  assert.match(closeGeneration, /UPDATE "user_sessions".*"revocation_reason"/);
  assert.match(closeFamily, /UPDATE "session_families"/);
});

for (const rotations of [0, 1, 2]) {
  test(`logout cierra la generación actual tras ${rotations} rotaciones y preserva las demás familias`, async (t) => {
    const { token, family, generations, independent, unrelated, steps } = mockLogout(t, { rotations });
    const history = generations.slice(0, -1).map((row) => ({ ...row }));
    generations.at(-1).expires_at = rotations ? 99 : 101;
    await revokeSession(token, family.user_id);
    assert.deepEqual(steps, logoutOrder);
    assert.equal(family.revoked_at, 100);
    assert.equal(generations.at(-1).revocation_reason, "logout");
    assert.equal(generations.at(-1).revoked_at, 100);
    assert.deepEqual(generations.slice(0, -1), history);
    assert.equal(independent.revoked_at, null);
    assert.equal(unrelated.revoked_at, null);
  });
}

test("logout conserva elegibilidad si caduca mientras espera el bloqueo familiar", async (t) => {
  const { token, family, steps } = mockLogout(t, { afterWait: ({ clock }) => { clock.now = 102; } });
  await revokeSession(token);
  assert.deepEqual(steps, logoutOrder);
  assert.equal(family.revoked_at, 102);
});

for (const change of ["ausente", "desconocida", "caducada", "igualdad", "historical", "logout", "referencia cambiada"]) {
  test("logout sin revocación persistente: " + change, async (t) => {
    const { token, family, original, steps } = mockLogout(t, {
      afterWait: change === "referencia cambiada" ? ({ original }) => { original.token_hash = "diferente"; } : undefined,
    });
    if (change === "caducada" || change === "igualdad") original.expires_at = change === "caducada" ? 99 : 100;
    if (change === "historical" || change === "logout") {
      original.revocation_reason = change;
      original.revoked_at = 90;
    }
    await revokeSession(change === "ausente" ? undefined : change === "desconocida" ? "otro" : token);
    const lookupOnly = ["desconocida", "caducada", "igualdad"].includes(change);
    assert.deepEqual(steps, change === "ausente" ? [] : lookupOnly
      ? ["begin", "lookup", "commit"] : ["begin", "lookup", "family", "generation", "commit"]);
    assert.equal(family.revoked_at, null);
  });
}

for (const state of ["vigente", "caducada", "rotada", "historical", "logout"]) {
  test("logout detecta identidad discrepante antes de descartar referencia " + state, async (t) => {
    const { token, family, original, steps } = mockLogout(t);
    if (state === "caducada") original.expires_at = 99;
    if (["rotada", "historical", "logout"].includes(state)) {
      original.revoked_at = 90;
      original.revocation_reason = state === "rotada" ? "rotated" : state;
    }
    await assert.rejects(revokeSession(token, randomUUID()), { code: "SESSION_IDENTITY_CHANGED" });
    assert.deepEqual(steps, ["begin", "lookup", "rollback"]);
    assert.equal(family.revoked_at, null);
  });
}

test("logout repetido reconoce la familia terminal sin reescribir fechas", async (t) => {
  const { token, family, original, steps } = mockLogout(t);
  await revokeSession(token);
  const closed = { ...family };
  const revoked = { ...original };
  steps.length = 0;
  await revokeSession(token);
  assert.deepEqual(steps, ["begin", "lookup", "family", "generation", "commit"]);
  assert.deepEqual(family, closed);
  assert.deepEqual(original, revoked);
});

for (const fail of ["close-generation", "close-family", "commit"]) {
  test("logout propaga fallo sin reintentar: " + fail, async (t) => {
    const { token, family, original, steps, failure } = mockLogout(t, { fail });
    await assert.rejects(revokeSession(token), (error) => error === failure);
    const precommit = fail !== "commit";
    assert.deepEqual(steps, [...logoutOrder.slice(0, logoutOrder.indexOf(fail) + 1),
      ...(precommit ? ["rollback"] : [])]);
    if (precommit) {
      assert.equal(family.revoked_at, null);
      assert.equal(original.revoked_at, null);
    }
  });
}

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

const boundCsrf = "csrf-sintetico-de-familia";
const rotateBound = (token, metadata, expected) => rotateSession(token, metadata, expected, boundCsrf);

// Simulación de consultas, no de la exclusión mutua ni del rollback de PostgreSQL.
function mockRotation(t, { fail, confirm, afterWait } = {}) {
  const tx = { LOCK: { UPDATE: "UPDATE" } };
  const owner = User.build({ id: randomUUID(), username: "Fit", role: "user", is_active: true });
  const family = {
    id: randomUUID(), user_id: owner.id, revoked_at: null,
    csrf_token_hash: createHash("sha256").update(boundCsrf).digest("hex"),
  };
  const token = randomUUID();
  const hash = (value) => createHash("sha256").update(value).digest("hex");
  const original = {
    id: randomUUID(), family_id: family.id, user_id: owner.id,
    token_hash: hash(token), revoked_at: null, expires_at: 101, csrf_bound: true,
  };
  const independent = { ...original, id: randomUUID(), family_id: randomUUID(), token_hash: hash(randomUUID()) };
  const rows = [original, independent];
  const steps = [];
  const failure = new Error("Fallo de rotación simulado");
  const clock = { now: 100 };
  function step(name) {
    steps.push(name);
    if (fail === name) throw failure;
  }
  function matches(row, criteria) {
    return Object.entries(criteria).every(([key, value]) => row[key] === value);
  }
  t.mock.method(sequelize, "transaction", async (options, callback) => {
    assert.equal(options.isolationLevel, "READ COMMITTED");
    step("begin");
    const result = await callback(tx);
    step("commit");
    await confirm?.();
    return result;
  });
  t.mock.method(SessionFamily, "create", () => assert.fail("Familia nueva"));
  t.mock.method(SessionFamily, "update", () => assert.fail("No debe cambiar un vínculo existente"));
  t.mock.method(SessionFamily, "findOne", async (options) => {
    assert.equal(options.transaction, tx);
    assert.equal(options.lock, tx.LOCK.UPDATE);
    assert.deepEqual(options.where, { id: family.id, user_id: owner.id });
    step("family");
    afterWait?.({ family, original, clock });
    return matches(family, options.where) ? family : null;
  });
  t.mock.method(UserSession, "findOne", async (options) => {
    assert.equal(options.transaction, tx);
    if (!options.lock) {
      step("lookup");
      assert.deepEqual(Object.keys(options.where), ["token_hash"]);
      const row = rows.find((item) => matches(item, options.where));
      return row && { id: row.id, family_id: row.family_id, user_id: row.user_id };
    }
    step("generation");
    assert.equal(options.lock, tx.LOCK.UPDATE);
    assert.deepEqual(Object.keys(options.where).sort(),
      ["family_id", "id", "revoked_at", "token_hash", "user_id"]);
    return rows.find((row) => matches(row, options.where));
  });
  t.mock.method(User, "findByPk", async (id, options) => {
    assert.equal(options.transaction, tx);
    assert.equal(id, owner.id);
    step("user");
    return owner;
  });
  t.mock.method(UserSession, "update", async (values, options) => {
    assert.equal(options.transaction, tx);
    assert.deepEqual(values, { revoked_at: fn("clock_timestamp"), revocation_reason: "rotated" });
    const { expires_at, ...criteria } = options.where;
    assert.deepEqual(expires_at, { [Op.gt]: fn("clock_timestamp") });
    assert.equal(criteria.revoked_at, null);
    step("consume");
    const row = rows.find((item) => matches(item, criteria));
    if (!row || row.expires_at <= clock.now) return [0];
    Object.assign(row, values, { revoked_at: clock.now });
    return [1];
  });
  t.mock.method(UserSession, "create", async (values, options) => {
    assert.equal(options.transaction, tx);
    assert.equal(values.family_id, family.id);
    assert.equal(values.user_id, owner.id);
    assert.ok(!rows.some((row) => row.family_id === family.id && row.revoked_at === null));
    step("insert");
    const next = { ...values, id: randomUUID(), revoked_at: null };
    rows.push(next);
    return next;
  });
  const sign = jwt.sign;
  t.mock.method(jwt, "sign", (...args) => {
    step("sign");
    return sign(...args);
  });
  return { token, owner, family, original, rows, steps, clock, failure, hash };
}

const rotationOrder = ["begin", "lookup", "family", "generation", "user", "consume", "insert", "sign", "commit"];

test("refresh conserva familia, propietario, hash histórico y firma solo la sucesora", async (t) => {
  const { token, owner, family, original, rows, steps, hash } = mockRotation(t);
  const independent = { ...rows[1] };
  const result = await rotateBound(token, {}, owner.id);
  assert.equal(result.csrfToken, boundCsrf);
  assert.deepEqual(steps, rotationOrder);
  assert.equal(rows.length, 3);
  assert.deepEqual(rows[1], independent);
  assert.equal(family.revoked_at, null);
  assert.equal(original.revocation_reason, "rotated");
  assert.equal(original.revoked_at, 100);
  assert.equal(original.token_hash, hash(token));
  assert.notEqual(result.sessionId, original.id);
  assert.equal(result.sessionId, rows[2].id);
  assert.equal(rows[2].token_hash, hash(result.refreshToken));
  const payload = jwt.verify(result.accessToken, process.env.JWT_SECRET);
  assert.equal(payload.sid, rows[2].id);
  assert.equal(payload.sub, owner.id);
  assert.equal(result.user.id, owner.id);
});

test("tres rotaciones conservan la familia y rechazan cada token consumido", async (t) => {
  const { token, family, rows } = mockRotation(t);
  let current = token;
  for (let i = 0; i < 3; i++) {
    const next = await rotateBound(current);
    await assert.rejects(rotateBound(current), { code: "INVALID_SESSION" });
    current = next.refreshToken;
  }
  const generations = rows.filter((row) => row.family_id === family.id);
  assert.equal(new Set(generations.map((row) => row.id)).size, 4);
  assert.deepEqual(generations.map((row) => row.revocation_reason ?? null),
    ["rotated", "rotated", "rotated", null]);
});

for (const [name, change] of [
  ["familia revocada", ({ family }) => { family.revoked_at = 99; }],
  ["propietario familiar cambiado", ({ family }) => { family.user_id = randomUUID(); }],
  ["generación consumida", ({ original }) => { original.revoked_at = 99; }],
  ["hash cambiado", ({ original }) => { original.token_hash = "otro"; }],
  ["otra familia", ({ original }) => { original.family_id = randomUUID(); }],
  ["otro propietario", ({ original }) => { original.user_id = randomUUID(); }],
  ["otra generación", ({ original }) => { original.id = randomUUID(); }],
  ["caducidad durante la espera", ({ clock }) => { clock.now = 102; }],
  ["igualdad exacta con expires_at", ({ clock }) => { clock.now = 101; }],
]) {
  test("refresh revalida tras esperar: " + name, async (t) => {
    const { token, steps, rows } = mockRotation(t, { afterWait: change });
    await assert.rejects(rotateBound(token), { code: "INVALID_SESSION" });
    assert.equal(rows.length, 2);
    assert.ok(!steps.includes("commit"));
    assert.ok(!steps.includes("insert"));
    assert.equal(rows[0].revocation_reason, undefined);
  });
}

for (const name of ["caducada", "inactivo", "identidad distinta", "desconocido", "ausente"]) {
  test("refresh sin sucesora: " + name, async (t) => {
    const { token, owner, original, steps } = mockRotation(t);
    if (name === "caducada") original.expires_at = 99;
    if (name === "inactivo") owner.is_active = false;
    const mismatch = name === "identidad distinta";
    const input = name === "ausente" ? undefined : name === "desconocido" ? randomUUID() : token;
    await assert.rejects(rotateBound(input, {}, mismatch ? randomUUID() : owner.id), {
      code: mismatch ? "SESSION_IDENTITY_CHANGED" : "INVALID_SESSION",
    });
    assert.equal(original.revoked_at, null);
    assert.ok(!steps.includes("insert"));
    assert.ok(!steps.includes("commit"));
  });
}

for (const fail of ["consume", "insert", "sign", "commit"]) {
  test("refresh propaga el fallo sin entregar ni reintentar: " + fail, async (t) => {
    const { token, failure, steps } = mockRotation(t, { fail });
    await assert.rejects(rotateBound(token), (error) => error === failure);
    assert.deepEqual(steps, rotationOrder.slice(0, rotationOrder.indexOf(fail) + 1));
  });
}

test("refresh no entrega credenciales antes de confirmar", async (t) => {
  const pending = Promise.withResolvers();
  const reached = Promise.withResolvers();
  const { token } = mockRotation(t, { confirm: () => {
    reached.resolve();
    return pending.promise;
  } });
  let delivered = false;
  const result = rotateBound(token).then((value) => { delivered = true; return value; });
  await Promise.race([reached.promise, result]);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(delivered, false);
  pending.resolve();
  assert.ok((await result).accessToken);
});

for (const missing of ["familia", "transacción"]) {
  test("emisión inicial rechaza creación sin " + missing, async (t) => {
    t.mock.method(sequelize, "transaction", (callback) =>
      callback(missing === "transacción" ? undefined : {}));
    t.mock.method(User, "create", async () => ({ id: randomUUID() }));
    t.mock.method(SessionFamily, "create", async () =>
      ({ id: missing === "familia" ? undefined : randomUUID() }));
    const create = t.mock.method(UserSession, "create", () => assert.fail("Inserción sin garantías"));
    await assert.rejects(register(registration), /requiere transacción y familia/);
    assert.equal(create.mock.callCount(), 0);
  });
}
