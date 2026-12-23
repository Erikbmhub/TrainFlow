// Requiere TF-023 desechable con las primeras doce migraciones aplicadas.
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import request from "supertest";
import { verifyDisposable } from "./helpers/disposable.js";

const { sequelize } = await import("../src/config/database.js");
after(() => sequelize.close());
await verifyDisposable(sequelize);
const { User, UserSession } = await import("../src/models/associations.js");
const { createAccessToken, hashPassword } = await import("../src/services/auth.service.js");
const migrationName = "20261223120000-bind-family-csrf.cjs";
const { default: migration } = await import(`../migrations/${migrationName}`);
const rows = async (sql, bind = []) => (await sequelize.query(sql, { bind }))[0];
const hash = (token) => createHash("sha256").update(token).digest("hex");
const secret = () => randomBytes(32).toString("base64url");
const migrationNames = async () => (await rows('SELECT name FROM "SequelizeMeta" ORDER BY name')).map(({ name }) => name);

async function seedLegacy(user, { familyId = randomUUID(), rotated = false, expired = false } = {}) {
  const [family] = await rows("SELECT id FROM session_families WHERE id=$1", [familyId]);
  if (!family) await rows("INSERT INTO session_families (id, user_id) VALUES ($1,$2)", [familyId, user.id]);
  const refresh = secret();
  const sid = randomUUID();
  await rows(`INSERT INTO user_sessions
    (id, user_id, family_id, token_hash, expires_at, created_at, updated_at, revoked_at, revocation_reason)
    VALUES ($1,$2,$3,$4, now() + CASE WHEN $5 THEN interval '-1 minute' ELSE interval '1 day' END,
      now(), now(), CASE WHEN $6 THEN now() END, CASE WHEN $6 THEN 'rotated' END)`,
  [sid, user.id, familyId, hash(refresh), expired, rotated]);
  return { familyId, sid, refresh, csrf: secret(), access: createAccessToken(user, sid) };
}

assert.equal((await migrationNames()).length, 12);
assert.equal((await rows("SELECT count(*)::int AS count FROM session_families"))[0].count, 0);
const user = await User.create({
  username: "LegacyFit", email: "legacy@example.test", password_hash: await hashPassword("Ficticia2026!"),
});
const legacy = await seedLegacy(user);
const historical = await seedLegacy(user, { familyId: legacy.familyId, rotated: true });
const originalExpiry = (await rows("SELECT expires_at FROM user_sessions WHERE id=$1", [legacy.sid]))[0].expires_at;

await verifyDisposable(sequelize);
await promisify(execFile)(process.execPath, [
  "node_modules/sequelize-cli/lib/sequelize", "db:migrate", "--to", migrationName, "--env", "test",
  "--config", "tests/helpers/session-family-cli.cjs", "--migrations-path", "migrations",
], { cwd: fileURLToPath(new URL("../", import.meta.url)), timeout: 60000 });

const { default: app } = await import("../src/app.js");
assert.equal((await request(app).get("/api/health")).status, 200);

function api(method, path, auth, csrf = auth.csrf) {
  return request(app)[method](path)
    .set("Cookie", `trainflow_access=${auth.access}; trainflow_refresh=${auth.refresh}; trainflow_csrf=${csrf}`)
    .set("X-CSRF-Token", csrf);
}

function credentials(response) {
  assert.ok(Array.isArray(response.headers["set-cookie"]));
  const cookies = Object.fromEntries(response.headers["set-cookie"].map((header) => header.split(";", 1)[0].split("=")));
  return {
    access: cookies.trainflow_access,
    refresh: cookies.trainflow_refresh,
    csrf: cookies.trainflow_csrf,
  };
}

async function state(familyId) {
  const [family] = await rows("SELECT csrf_token_hash, revoked_at FROM session_families WHERE id=$1", [familyId]);
  const generations = await rows(`
    SELECT id, csrf_bound, revoked_at, revocation_reason, expires_at
    FROM user_sessions WHERE family_id=$1 ORDER BY id`, [familyId]);
  return { family, generations };
}

async function rejectsWithoutCookies(response, status) {
  const result = await response.expect(status);
  assert.equal(result.headers["set-cookie"], undefined);
}

test("migración aditiva preserva referencias, vigencia y acceso legado; el primer refresh vincula", async () => {
  const names = await migrationNames();
  assert.equal(names.length, 13);
  assert.equal(names.at(-1), migrationName);
  const before = await state(legacy.familyId);
  assert.equal(before.family.csrf_token_hash, null);
  assert.equal(before.generations.length, 2);
  assert.ok(before.generations.every(({ csrf_bound }) => !csrf_bound));
  assert.deepEqual(before.generations.find(({ id }) => id === legacy.sid).expires_at, originalExpiry);
  await api("get", "/api/auth/me", legacy).expect(200);
  await api("post", "/api/plans", legacy).send({}).expect(400);

  await rejectsWithoutCookies(api("post", "/api/auth/refresh", historical), 401);
  assert.equal((await state(legacy.familyId)).family.csrf_token_hash, null);
  const upgraded = credentials(await api("post", "/api/auth/refresh", legacy).expect(200));
  assert.ok(upgraded.csrf !== legacy.csrf);
  const after = await state(legacy.familyId);
  assert.ok(after.family.csrf_token_hash === hash(upgraded.csrf));
  assert.equal(after.generations.find(({ id }) => id === legacy.sid).revocation_reason, "rotated");
  assert.equal(after.generations.filter(({ csrf_bound, revoked_at }) => csrf_bound && !revoked_at).length, 1);
  await api("get", "/api/auth/me", upgraded).expect(200);
  await api("get", "/api/auth/me", legacy).expect(401);
  await rejectsWithoutCookies(api("post", "/api/auth/refresh", historical), 401);

  const expired = await seedLegacy(user, { familyId: legacy.familyId, rotated: true, expired: true });
  await api("post", "/api/auth/logout", expired).expect(204);
  await api("get", "/api/auth/me", upgraded).expect(200);
  await api("post", "/api/auth/logout", historical).expect(204);
  await api("get", "/api/auth/me", upgraded).expect(401);
});

test("familias nuevas no regresan a la igualdad simple; aíslan CSRF y conservan D5", async () => {
  const account = { username: "NuevaFit", email: "nueva@example.test", password: "Ficticia2026!" };
  const first = credentials(await request(app).post("/api/auth/register").send(account).expect(201));
  const second = credentials(await request(app).post("/api/auth/login")
    .send({ identifier: account.username, password: account.password }).expect(200));
  const [families] = await rows(`
    SELECT count(*)::int AS count FROM session_families
    WHERE csrf_token_hash IN ($1, $2)`, [hash(first.csrf), hash(second.csrf)]);
  assert.equal(families.count, 2);

  await rejectsWithoutCookies(api("post", "/api/auth/refresh", first, second.csrf), 403);
  await rejectsWithoutCookies(api("post", "/api/auth/logout", first, second.csrf), 403);
  await api("post", "/api/plans", first, second.csrf).send({}).expect(403);
  await api("post", "/api/plans", first).send({}).expect(400);
  const renewed = credentials(await api("post", "/api/auth/refresh", first).expect(200));
  assert.ok(renewed.csrf === first.csrf);
  await rejectsWithoutCookies(api("post", "/api/auth/refresh", first), 401);
  await rejectsWithoutCookies(api("post", "/api/auth/logout", first, second.csrf), 403);
  await api("post", "/api/auth/logout", first).expect(204);
  await api("get", "/api/auth/me", renewed).expect(401);
  await api("get", "/api/auth/me", second).expect(200);
  const [expired] = await rows("UPDATE user_sessions SET expires_at=now() WHERE token_hash=$1 RETURNING family_id",
    [hash(second.refresh)]);
  await rejectsWithoutCookies(api("post", "/api/auth/logout", second, first.csrf), 403);
  await api("post", "/api/auth/logout", second).expect(204);
  assert.equal((await state(expired.family_id)).family.revoked_at, null);
});

test("rollback de una transición no deja vínculo ni consume la referencia; un solo refresh concurrente gana", async () => {
  const old = await seedLegacy(user);
  const before = await state(old.familyId);
  const hook = "tf075-rollback-after-binding";
  UserSession.addHook("beforeCreate", hook, (session) => {
    if (session.family_id === old.familyId) throw new Error("Fallo sintético tras fijar el vínculo");
  });
  try {
    await rejectsWithoutCookies(api("post", "/api/auth/refresh", old), 500);
  } finally {
    UserSession.removeHook("beforeCreate", hook);
  }
  assert.deepEqual(await state(old.familyId), before);
  await api("get", "/api/auth/me", old).expect(200);

  const responses = await Promise.all([
    api("post", "/api/auth/refresh", old),
    api("post", "/api/auth/refresh", old),
  ]);
  assert.deepEqual(responses.map(({ status }) => status).sort(), [200, 401]);
  const winner = credentials(responses.find(({ status }) => status === 200));
  const loser = responses.find(({ status }) => status === 401);
  assert.equal(loser.headers["set-cookie"], undefined);
  const after = await state(old.familyId);
  assert.ok(after.family.csrf_token_hash === hash(winner.csrf));
  assert.equal(after.generations.length, 2);
  assert.equal(after.generations.filter(({ revoked_at }) => revoked_at === null).length, 1);
  await api("post", "/api/auth/logout", old).expect(204);
  await api("get", "/api/auth/me", winner).expect(401);
});

test("PostgreSQL rechaza un resumen inválido y no permite revertir el esquema con vínculos", async () => {
  await assert.rejects(rows("UPDATE session_families SET csrf_token_hash='incorrecto' WHERE id=$1", [legacy.familyId]),
    (error) => error.original?.code === "23514" && error.original?.constraint === "session_families_csrf_hash_check");
  await verifyDisposable(sequelize);
  await assert.rejects(migration.down(sequelize.getQueryInterface()), /No se puede retirar el vínculo CSRF/);
  assert.ok((await state(legacy.familyId)).family.csrf_token_hash);
});
