// Ensayo exclusivo sobre una base TF-023 nueva con las 12 migraciones aplicadas.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";
import request from "supertest";
import { verifyDisposable } from "./helpers/disposable.js";

const url = new URL(process.env.DATABASE_URL);
assert.equal(url.protocol, "postgres:");
assert.ok(url.port && process.env.JWT_SECRET?.length >= 32);
const { sequelize } = await import("../src/config/database.js");
after(() => sequelize.close());
assert.equal(Number(sequelize.config.port), Number(url.port));
await verifyDisposable(sequelize);
const { default: app } = await import("../src/app.js");
const { User, SessionFamily, UserSession } = await import("../src/models/associations.js");
const { createAccessToken } = await import("../src/services/auth.service.js");

const rows = async (sql, bind = []) => (await sequelize.query(sql, { bind }))[0];
const account = () => ({
  username: "Fit" + randomUUID().slice(0, 8),
  email: randomUUID() + "@example.com",
  password: randomUUID().slice(0, 16),
});
const post = (path, body) => request(app).post("/api/auth/" + path).send(body);
const login = (user, identifier = user.username) =>
  post("login", { identifier, password: user.password });

// Lecturas fuera de la transacción HTTP. Comparar todas las filas sin imprimir secretos.
async function snapshot() {
  const state = {};
  for (const table of ["users", "session_families", "user_sessions"]) {
    state[table] = await rows(`SELECT id, md5(to_jsonb(t)::text) AS fingerprint FROM ${table} t ORDER BY id`);
  }
  return state;
}

before(async () => {
  const health = await request(app).get("/api/health");
  assert.equal(health.status, 200);
  assert.equal(health.body.status, "ok");
  await verifyDisposable(sequelize);
  const meta = await rows('SELECT name FROM "SequelizeMeta" ORDER BY name');
  assert.equal(meta.length, 12);
  assert.equal(meta.at(-1).name, "20261218230000-create-session-families.cjs");
  assert.deepEqual(await snapshot(), { users: [], session_families: [], user_sessions: [] });
});

function verify(token) {
  return jwt.verify(token, process.env.JWT_SECRET, {
    algorithms: ["HS256"], issuer: "trainflow-api", audience: "trainflow-web",
  });
}

function cookie(response, name, seconds, httpOnly) {
  const header = response.headers["set-cookie"].find(value => value.startsWith(name + "="));
  assert.ok(header);
  const [pair, ...flags] = header.split("; ");
  assert.ok(flags.includes("Path=/") && flags.includes("SameSite=Lax"));
  assert.ok(flags.includes("Max-Age=" + seconds));
  assert.equal(flags.includes("HttpOnly"), httpOnly);
  assert.equal(flags.includes("Secure"), false);
  const value = pair.slice(name.length + 1);
  assert.ok(value);
  return value;
}

async function emission(response, input, count) {
  assert.equal(response.status, count === 1 ? 201 : 200);
  assert.deepEqual(Object.keys(response.body).sort(), ["message", "user"]);
  assert.equal(response.body.message, count === 1 ? "Usuario registrado correctamente." : "Acceso correcto.");
  const { user } = response.body;
  const [stored] = await rows(`SELECT id, username, email, role, subscription_type,
    profile_image_url, is_active, email_verified, created_at, updated_at FROM users WHERE email=$1`, [input.email]);
  assert.ok(stored && stored.is_active && stored.username === input.username);
  assert.deepEqual(user, JSON.parse(JSON.stringify(stored)));
  assert.equal(response.headers["set-cookie"].length, 3);
  const token = cookie(response, "trainflow_access", 900, true);
  const refresh = cookie(response, "trainflow_refresh", 604800, true);
  assert.ok(cookie(response, "trainflow_csrf", 604800, false) !== refresh);
  const payload = verify(token);
  assert.deepEqual(Object.keys(payload).sort(), ["aud", "exp", "iat", "iss", "role", "sid", "sub", "username"]);
  assert.equal(payload.sub, user.id);
  assert.equal(payload.exp - payload.iat, 900);
  const [totals] = await rows(`SELECT
    (SELECT count(*)::int FROM session_families WHERE user_id=$1) AS families,
    (SELECT count(*)::int FROM user_sessions WHERE user_id=$1) AS generations`, [user.id]);
  assert.deepEqual(totals, { families: count, generations: count });
  const result = await rows(`SELECT s.family_id FROM user_sessions s JOIN session_families f
    ON (s.family_id,s.user_id)=(f.id,f.user_id)
    WHERE s.id=$1 AND s.user_id=$2 AND s.token_hash=$3 AND s.expires_at>clock_timestamp()
    AND s.revoked_at IS NULL AND s.revocation_reason IS NULL AND f.revoked_at IS NULL`,
    [payload.sid, user.id, createHash("sha256").update(refresh).digest("hex")]);
  assert.equal(result.length, 1);
  return { token, sid: payload.sid, family: result[0].family_id, user };
}

async function me(token, status, expected, message = "Sesión no válida.") {
  verify(token);
  const call = request(app).get("/api/auth/me").set("Cookie", "trainflow_access=" + token);
  if (expected) call.set("x-expected-user-id", expected);
  const response = await call;
  assert.equal(response.status, status);
  assert.ok(!response.headers["set-cookie"]);
  if (status === 200) {
    const { id, username, role, subscription_type } = first.user;
    assert.deepEqual(response.body, { user: { id, username, role, subscription_type } });
  } else if (status === 409) {
    assert.deepEqual(response.body, {
      code: "SESSION_IDENTITY_CHANGED", message: "La identidad de la sesión ha cambiado.",
    });
  } else {
    assert.deepEqual(response.body, { message: message });
  }
}

// Escenario secuencial: cuatro registros y seis logins, sin reiniciar contadores.
const owner = account();
let first, second, third;
test("registro 201: usuario, familia, generación, hash, cookies y acceso", async () => {
  first = await emission(await post("register", owner), owner, 1);
  assert.equal((await snapshot()).users.length, 1);
  await me(first.token, 200);
});

test("login por username y email: tres sesiones independientes y anteriores intactas", async () => {
  second = await emission(await login(owner, owner.username.toUpperCase()), owner, 2);
  third = await emission(await login(owner, owner.email.toUpperCase()), owner, 3);
  const sessions = [first, second, third];
  assert.equal(new Set(sessions.map(s => s.family)).size, 3);
  assert.equal(new Set(sessions.map(s => s.sid)).size, 3);
  for (const session of sessions) await me(session.token, 200);
});

async function deniedLogin(input) {
  const state = await snapshot();
  const response = await login(input);
  assert.equal(response.status, 401);
  assert.deepEqual(response.body, { message: "Credenciales no válidas." });
  assert.ok(!response.headers["set-cookie"]);
  assert.deepEqual(await snapshot(), state);
}

test("contraseña incorrecta: 401 sin cambios", async () => {
  await deniedLogin({ ...owner, password: randomUUID().slice(0, 16) });
});

for (const operation of ["register", "login"]) {
  for (const point of ["generation", "sign"]) {
    test(`${operation}: rollback real por fallo en ${point}`, async t => {
      const state = await snapshot();
      let transaction, inserted = 0, injected = 0;
      const fail = () => {
        injected++;
        throw new Error("Fallo controlado II.4");
      };
      SessionFamily.addHook("afterCreate", "observe", (_, options) => {
        transaction = options.transaction;
      });
      UserSession.addHook("afterCreate", "observe", () => { inserted++; });
      if (point === "generation") UserSession.addHook("beforeCreate", "inject", fail);
      else t.mock.method(jwt, "sign", fail);
      try {
        const response = await (operation === "register" ? post("register", account()) : login(owner));
        assert.equal(response.status, 500);
        assert.ok(!response.headers["set-cookie"]);
        assert.deepEqual(response.body, { message: operation === "register"
          ? "No se pudo registrar el usuario." : "No se pudo iniciar sesión." });
        assert.equal(injected, 1);
        assert.equal(inserted, point === "sign" ? 1 : 0);
        assert.equal(transaction?.finished, "rollback");
        assert.deepEqual(await snapshot(), state);
      } finally {
        SessionFamily.removeHook("afterCreate", "observe");
        UserSession.removeHook("afterCreate", "observe");
        UserSession.removeHook("beforeCreate", "inject");
      }
    });
  }
}

test("sid inexistente o de otro propietario: 401; identidad discrepante: 409", async () => {
  const input = account();
  const other = await emission(await post("register", input), input, 1);
  await me(createAccessToken(first.user, randomUUID()), 401);
  await me(createAccessToken(first.user, other.sid), 401);
  await me(first.token, 409, other.user.id);
});

test("usuario desactivado: login sin emisión y acceso denegado con JWT vigente", async () => {
  await me(first.token, 200);
  await User.update({ is_active: false }, { where: { id: first.user.id } });
  try {
    await deniedLogin(owner);
    await me(first.token, 401, undefined, "Usuario no disponible.");
  } finally {
    await User.update({ is_active: true }, { where: { id: first.user.id } });
  }
  await me(first.token, 200);
});

test("familia revocada con generación abierta: 401 sin afectar a las demás", async () => {
  await me(first.token, 200);
  const changed = await rows(`UPDATE session_families SET revoked_at=created_at, updated_at=created_at
    WHERE id=$1 RETURNING id`, [first.family]);
  assert.equal(changed.length, 1);
  assert.equal((await rows("SELECT id FROM user_sessions WHERE id=$1 AND revoked_at IS NULL AND expires_at>now()", [first.sid])).length, 1);
  await me(first.token, 401);
  await me(second.token, 200);
  await me(third.token, 200);
});

test("generación revocada con familia activa: 401", async () => {
  await me(second.token, 200);
  await UserSession.update({ revoked_at: new Date(), revocation_reason: "rotated" }, { where: { id: second.sid } });
  await me(second.token, 401);
  assert.equal(await SessionFamily.count({ where: { id: second.family, revoked_at: null } }), 1);
  await me(third.token, 200);
});

test("generación caducada con familia activa: 401 sin revocación", async () => {
  await me(third.token, 200);
  await UserSession.update({ expires_at: new Date(Date.now() - 60000) }, { where: { id: third.sid } });
  await me(third.token, 401);
  assert.equal(await SessionFamily.count({ where: { id: third.family, revoked_at: null } }), 1);
  assert.equal(await UserSession.count({ where: { id: third.sid, revoked_at: null } }), 1);
});
