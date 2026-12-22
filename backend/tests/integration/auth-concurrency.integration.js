import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { setTimeout as pollInterval } from "node:timers/promises";
import request from "supertest";
import jwt from "jsonwebtoken";
import { sequelize } from "../../src/config/database.js";
import { SessionFamily } from "../../src/models/associations.js";
import { login } from "../../src/services/auth.service.js";
import {
  app, UserSession, AUTH_COOKIE_NAME, REFRESH_COOKIE_NAME, CSRF_COOKIE_NAME,
  withTestUser, loginUser, getCookie, getCookieValue, TEST_PASSWORD,
} from "../helpers/auth.helpers.js";

const rows = async (sql, bind = [], transaction) =>
  (await sequelize.query(sql, { bind, transaction }))[0];
const pid = async (transaction) => (await rows("SELECT pg_backend_pid() AS pid", [], transaction))[0].pid;
const sessionId = ({ access }) => jwt.decode(getCookieValue(access)).sid;
const me = (credentials) => request(app).get("/api/auth/me").set("Cookie", credentials.access);

function authRaceTest(name, run) {
  test("TF-075: " + name, {
    skip: !process.env.TF023_DISPOSABLE && "Solo PostgreSQL desechable verificado",
    timeout: 20000,
  }, (t) => withTestUser((user) => run(user, t)));
}

function mutate(operation, credentials, expected) {
  const post = request(app).post(`/api/auth/${operation}`)
    .set("Cookie", credentials.cookies)
    .set("x-csrf-token", credentials.csrfToken)
    .timeout(12000);
  return expected ? post.set("x-expected-user-id", expected) : post;
}

function credentials(access, refresh, csrf) {
  return { access, csrfToken: getCookieValue(csrf), cookies: [access, refresh, csrf].join("; ") };
}

// Las tres carreras históricas conservan login HTTP. Las nuevas preparan
// credenciales mediante el servicio real sin agotar la cuota del archivo.
async function fixture(user) {
  const result = await login({ identifier: user.username, password: TEST_PASSWORD });
  return credentials(`${AUTH_COOKIE_NAME}=${result.accessToken}`,
    `${REFRESH_COOKIE_NAME}=${result.refreshToken}`, `${CSRF_COOKIE_NAME}=${result.csrfToken}`);
}

function issued(response) {
  assert.equal(response.status, 200);
  return credentials(...[AUTH_COOKIE_NAME, REFRESH_COOKIE_NAME, CSRF_COOKIE_NAME]
    .map((name) => getCookie(response, name)));
}

function assertCleared(response) {
  assert.equal(response.status, 204);
  assert.equal(response.text, "");
  const cookies = response.headers["set-cookie"];
  assert.equal(cookies.length, 3);
  for (const name of [AUTH_COOKIE_NAME, REFRESH_COOKIE_NAME, CSRF_COOKIE_NAME]) {
    assert.ok(cookies.some((value) => value.startsWith(name + "=;") &&
      value.includes("Expires=Thu, 01 Jan 1970 00:00:00 GMT")));
  }
}

async function assertUnusable(auth, owner) {
  assert.equal((await me(auth)).status, 401);
  const refresh = await mutate("refresh", auth, owner);
  assert.equal(refresh.status, 401);
  assert.equal(refresh.headers["set-cookie"], undefined);
}

async function session(auth) {
  return UserSession.findByPk(sessionId(auth));
}

async function familyState(id, transaction) {
  const [family] = await rows(`SELECT revoked_at::text AS revoked, updated_at::text AS updated,
    COALESCE(revoked_at >= created_at AND revoked_at <= updated_at, false) AS chronological
    FROM session_families WHERE id=$1`, [id], transaction);
  const generations = await rows(`SELECT id, revoked_at::text AS revoked, updated_at::text AS updated,
    revocation_reason AS reason FROM user_sessions WHERE family_id=$1 ORDER BY id`, [id], transaction);
  return { family, generations };
}

async function until(description, check) {
  const deadline = performance.now() + 7000;
  while (performance.now() < deadline) {
    const value = await check();
    if (value) return value;
    // Solo limita el sondeo. La condición de PostgreSQL, no el tiempo, libera la barrera.
    await pollInterval(20);
  }
  assert.fail(description);
}

async function blockedBy(waiter, holder) {
  return until("PostgreSQL no observó espera por el bloqueo familiar", async () => {
    const [activity] = await rows(`SELECT query LIKE '%session_families%' AND query LIKE '%FOR UPDATE%' AS family_lock,
      wait_event_type, pg_blocking_pids(pid) AS blockers FROM pg_stat_activity WHERE pid=$1`, [waiter]);
    return activity?.family_lock && activity.wait_event_type === "Lock" && activity.blockers.includes(holder);
  });
}

function awaiting(barrier, response) {
  return Promise.race([barrier, response.then(({ status }) =>
    assert.fail(`HTTP ${status} antes de alcanzar la barrera familiar`))]);
}

async function runOrdered(first, second, auth, familyId, owner) {
  const locked = Promise.withResolvers();
  const waiting = Promise.withResolvers();
  const release = Promise.withResolvers();
  const hook = "tf075-family-race";
  let holderTx;
  let winner;
  let loser;
  SessionFamily.addHook("beforeFind", hook, async ({ lock, transaction }) => {
    if (!lock) return;
    if (!holderTx) holderTx = transaction;
    else waiting.resolve(await pid(transaction));
  });
  SessionFamily.addHook("afterFind", hook, async (family, { lock, transaction }) => {
    if (!lock || transaction !== holderTx) return;
    assert.equal(family.id, familyId);
    locked.resolve(await pid(transaction));
    await release.promise;
  });
  try {
    winner = mutate(first, auth, owner).then((response) => response);
    const holder = await awaiting(locked.promise, winner);
    loser = mutate(second, auth, owner).then((response) => response);
    const waiter = await awaiting(waiting.promise, loser);
    await blockedBy(waiter, holder);
    console.log(`TF-075 pg_blocking_pids: ${first} → ${second}; FOR UPDATE familiar observado`);
    release.resolve();
    return await Promise.all([winner, loser]);
  } finally {
    release.resolve();
    await Promise.allSettled([winner, loser]);
    SessionFamily.removeHook("beforeFind", hook);
    SessionFamily.removeHook("afterFind", hook);
  }
}

for (const [first, second, statuses] of [
  ["refresh", "refresh", [200, 401]],
  ["refresh", "logout", [200, 204]],
  ["logout", "refresh", [204, 401]],
  ["logout", "logout", [204, 204]],
]) {
  authRaceTest(`${first} gana el bloqueo familiar frente a ${second}`, async (user) => {
    const prepare = second === "logout" && first === "logout" ? fixture : loginUser;
    const original = await prepare(user);
    const independent = await prepare(user);
    const originalRow = await session(original);
    const independentRow = await session(independent);
    const untouched = await familyState(independentRow.family_id);
    const results = await runOrdered(first, second, original, originalRow.family_id, user.id);

    assert.deepEqual(results.map(({ status }) => status), statuses);
    for (const response of results) {
      if (response.status === 204) assertCleared(response);
      if (response.status === 401) assert.equal(response.headers["set-cookie"], undefined);
    }
    const closed = first === "logout" || second === "logout";
    const state = await familyState(originalRow.family_id);
    assert.equal(Boolean(state.family.revoked), closed);
    assert.equal(state.family.chronological, closed);
    if (closed) assert.equal(state.family.revoked, state.family.updated);

    const next = first === "refresh" ? issued(results[0]) : null;
    assert.deepEqual(state.generations.map(({ id }) => id).sort(),
      [originalRow.id, ...(next ? [sessionId(next)] : [])].sort());
    assert.equal(state.generations.find(({ id }) => id === originalRow.id).reason,
      next ? "rotated" : "logout");
    await assertUnusable(original, user.id);

    if (next) {
      const row = state.generations.find(({ id }) => id === sessionId(next));
      assert.equal(row.reason, closed ? "logout" : null);
      if (closed) {
        assert.equal(row.revoked, row.updated);
        // Usar las credenciales de la respuesta de refresh solo tras confirmar logout.
        await assertUnusable(next, user.id);
      } else {
        assert.equal(row.revoked, null);
        assert.equal((await me(next)).status, 200);
        assert.equal((await mutate("refresh", next, user.id)).status, 200);
      }
    }

    assert.deepEqual(await familyState(independentRow.family_id), untouched);
    assert.equal((await me(independent)).status, 200);
    assert.equal((await mutate("refresh", independent, user.id)).status, 200);
  });
}

authRaceTest("G1 elegible cierra G3 caducada y conserva bajas históricas e idempotencia", async (user) => {
  const g1 = await fixture(user);
  const g2 = issued(await mutate("refresh", g1, user.id));
  const g3 = issued(await mutate("refresh", g2, user.id));
  const { family_id: familyId } = await session(g1);
  // Forzar GREATEST a preservar updated_at futuro, no solo el valor del reloj.
  await rows(`UPDATE session_families SET updated_at=clock_timestamp()+interval '1 minute' WHERE id=$1`, [familyId]);
  await rows(`UPDATE user_sessions SET expires_at=clock_timestamp()-interval '1 second',
    updated_at=clock_timestamp()+interval '2 minutes' WHERE id=$1`, [sessionId(g3)]);
  const before = await familyState(familyId);
  assert.equal(before.generations.length, 3);
  const updates = [];
  const hook = "tf075-logout-timestamp-sql";
  for (const model of [SessionFamily, UserSession]) {
    model.addHook("beforeBulkUpdate", hook, (options) => {
      options.logging = (sql) => updates.push(sql);
    });
  }
  try {
    assertCleared(await mutate("logout", g1, user.id));
  } finally {
    for (const model of [SessionFamily, UserSession]) model.removeHook("beforeBulkUpdate", hook);
  }
  assert.equal(updates.length, 2);
  assert.match(updates[0], /UPDATE "user_sessions"/);
  assert.match(updates[1], /UPDATE "session_families"/);
  for (const sql of updates) {
    assert.match(sql, /"revoked_at"=GREATEST\(statement_timestamp\(\), "created_at", "updated_at"\)/);
    assert.match(sql, /"updated_at"=GREATEST\(statement_timestamp\(\), "created_at", "updated_at"\)/);
  }
  const after = await familyState(familyId);
  assert.equal(after.family.chronological, true);
  assert.equal(after.family.revoked, before.family.updated);
  assert.equal(after.family.updated, before.family.updated);
  const current = after.generations.find(({ id }) => id === sessionId(g3));
  assert.equal(current.reason, "logout");
  assert.equal(current.revoked, current.updated);
  assert.equal(current.updated, before.generations.find(({ id }) => id === current.id).updated);
  const historical = (state) => state.generations.filter(({ id }) => id !== current.id);
  assert.deepEqual(historical(after), historical(before));
  assert.ok(historical(after).every(({ reason, revoked }) => reason === "rotated" && revoked));
  assertCleared(await mutate("logout", g1, user.id));
  assertCleared(await mutate("logout", g3, user.id));
  assert.deepEqual(await familyState(familyId), after);
  for (const auth of [g1, g2, g3]) await assertUnusable(auth, user.id);
});

for (const expired of [false, true]) {
  authRaceTest(`discrepancia de identidad: credencial ${expired ? "caducada" : "vigente"}`, async (user) => {
    const auth = await fixture(user);
    const { family_id: familyId } = await session(auth);
    if (expired) await rows("UPDATE user_sessions SET expires_at=clock_timestamp() WHERE id=$1", [sessionId(auth)]);
    const before = await familyState(familyId);
    const mismatch = await mutate("logout", auth, randomUUID());
    assert.equal(mismatch.status, 409);
    assert.equal(mismatch.body.code, "SESSION_IDENTITY_CHANGED");
    assert.equal(mismatch.headers["set-cookie"], undefined);
    assert.deepEqual(await familyState(familyId), before);
    if (expired) {
      assertCleared(await mutate("logout", auth, user.id));
      assert.deepEqual(await familyState(familyId), before);
    }
  });
}

for (const operation of ["logout", "refresh"]) {
  authRaceTest(`${operation} cruza caducidad mientras espera la familia`, async (user) => {
    const auth = await fixture(user);
    const { id, family_id: familyId } = await session(auth);
    const waiting = Promise.withResolvers();
    const hook = "tf075-family-expiry";
    SessionFamily.addHook("beforeFind", hook, async ({ lock, transaction }) => {
      if (lock) waiting.resolve(await pid(transaction));
    });
    let pending;
    let before;
    try {
      await sequelize.transaction(async (holder) => {
        await rows("SELECT id FROM session_families WHERE id=$1 FOR UPDATE", [familyId], holder);
        const holderPid = await pid(holder);
        // Confirmar la caducidad en otra conexión sin alterar el bloqueo familiar.
        await rows(`UPDATE user_sessions SET expires_at=clock_timestamp()+interval '3 seconds' WHERE id=$1`, [id]);
        before = await familyState(familyId);
        pending = mutate(operation, auth, user.id).then((response) => response);
        const waiter = await awaiting(waiting.promise, pending);
        await blockedBy(waiter, holderPid);
        const [start] = await rows(`SELECT a.query_start < s.expires_at AS eligible
          FROM pg_stat_activity a CROSS JOIN user_sessions s WHERE a.pid=$1 AND s.id=$2`, [waiter, id]);
        assert.equal(start.eligible, true, "La espera familiar empezó antes de expires_at");
        await until("No se observó el cruce de caducidad", async () => {
          const [state] = await rows("SELECT clock_timestamp() >= expires_at AS expired FROM user_sessions WHERE id=$1", [id]);
          return state.expired;
        });
        await blockedBy(waiter, holderPid);
        console.log(`TF-075 pg_blocking_pids/reloj: ${operation} empezó vigente y caducó aún bloqueado`);
      });
      const response = await pending;
      const after = await familyState(familyId);
      if (operation === "logout") {
        assertCleared(response);
        assert.equal(after.family.chronological, true);
        assert.equal(after.generations[0].reason, "logout");
      } else {
        assert.equal(response.status, 401);
        assert.equal(response.headers["set-cookie"], undefined);
        assert.deepEqual(after, before);
      }
      assert.equal(after.generations.length, 1);
      await assertUnusable(auth, user.id);
    } finally {
      await Promise.allSettled([pending]);
      SessionFamily.removeHook("beforeFind", hook);
    }
  });
}

authRaceTest("rollback real de logout tras ambas escrituras y antes del commit", async (user) => {
  const auth = await fixture(user);
  const { family_id: familyId } = await session(auth);
  const before = await familyState(familyId);
  const hook = "tf075-logout-precommit";
  let inside;
  SessionFamily.addHook("afterBulkUpdate", hook, async ({ transaction }) => {
    inside = await familyState(familyId, transaction);
    throw new Error("Fallo de ensayo antes del commit");
  });
  try {
    const response = await mutate("logout", auth, user.id);
    assert.equal(response.status, 500);
    assert.equal(response.headers["set-cookie"], undefined);
    assert.equal(inside?.family.chronological, true);
    assert.equal(inside.generations[0].reason, "logout");
    assert.deepEqual(await familyState(familyId), before);
    assert.equal((await me(auth)).status, 200);
    assert.equal((await mutate("refresh", auth, user.id)).status, 200);
  } finally {
    SessionFamily.removeHook("afterBulkUpdate", hook);
  }
});

for (const operation of ["refresh", "logout"]) {
  authRaceTest(`${operation}: COMMIT real persistido con confirmación no entregada al servicio`, async (user, t) => {
    const original = await fixture(user);
    const independent = await fixture(user);
    const { id, family_id: familyId } = await session(original);
    const { family_id: independentId } = await session(independent);
    const untouched = await familyState(independentId);
    const db = sequelize.getQueryInterface();
    const commit = db.commitTransaction;
    const transaction = t.mock.method(sequelize, "transaction");
    const rollback = t.mock.method(db, "rollbackTransaction");
    let committed = 0;
    const confirmation = t.mock.method(db, "commitTransaction", async function (...args) {
      // PostgreSQL recibe y confirma COMMIT. Inyectar el fallo antes de que
      // Sequelize devuelva confirmación al servicio; no simula un corte TCP.
      await commit.apply(this, args);
      committed++;
      throw new Error("Confirmación de commit suprimida por el ensayo");
    });

    let response;
    try {
      response = await mutate(operation, original, user.id);
      assert.equal(transaction.mock.callCount(), 1);
      assert.equal(confirmation.mock.callCount(), 1);
      assert.equal(committed, 1);
      assert.equal(rollback.mock.callCount(), 0);
    } finally {
      confirmation.mock.restore();
      rollback.mock.restore();
      transaction.mock.restore();
    }

    assert.equal(response.status, 500);
    assert.equal(response.headers["set-cookie"], undefined);
    assert.deepEqual(response.body, {
      message: operation === "refresh" ? "No se pudo renovar la sesión." : "No se pudo cerrar la sesión.",
    });
    const persisted = await familyState(familyId);
    const revoked = persisted.generations.find((row) => row.id === id);
    assert.ok(revoked?.revoked);
    if (operation === "logout") {
      assert.equal(persisted.family.chronological, true);
      assert.equal(persisted.generations.length, 1);
      assert.equal(revoked.reason, "logout");
    } else {
      assert.equal(persisted.family.revoked, null);
      assert.equal(persisted.generations.length, 2);
      assert.equal(revoked.reason, "rotated");
      const successor = persisted.generations.find((row) => row.id !== id);
      assert.equal(successor.revoked, null);
      assert.equal(successor.reason, null);
    }
    await assertUnusable(original, user.id);
    assert.deepEqual(await familyState(familyId), persisted);
    assert.deepEqual(await familyState(independentId), untouched);
    assert.equal((await me(independent)).status, 200);
    assert.equal((await mutate("refresh", independent, user.id)).status, 200);
  });
}
