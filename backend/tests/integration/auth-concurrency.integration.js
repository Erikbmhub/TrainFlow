import { test } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import jwt from "jsonwebtoken";
import {
  app, UserSession, AUTH_COOKIE_NAME, REFRESH_COOKIE_NAME, CSRF_COOKIE_NAME,
  withTestUser, loginUser, getCookie, getCookieValue,
} from "../helpers/auth.helpers.js";

// El ejecutor de Node aísla por archivo el contador de login en memoria.
const raceCases = [
  { first: "refresh", second: "refresh", statuses: [200, 401] },
  { first: "refresh", second: "logout", statuses: [200, 204] },
  { first: "logout", second: "refresh", statuses: [204, 401] },
];

function barrier() {
  let release;
  const wait = new Promise((resolve) => { release = resolve; });
  return { wait, release };
}

for (const { first, second, statuses } of raceCases) {
  test(`TF-075: ${first} gana el bloqueo frente a ${second}`, {
    skip: !process.env.TF023_DISPOSABLE && "Solo PostgreSQL desechable verificado",
    timeout: 15000,
  }, async () => {
    await withTestUser(async (user) => {
      const original = await loginUser(user);
      const independent = await loginUser(user);
      const sessionId = (access) => jwt.decode(getCookieValue(access)).sid;
      const originalId = sessionId(original.access);
      const independentId = sessionId(independent.access);
      const mutate = (operation, credentials) => request(app)
        .post(`/api/auth/${operation}`)
        .set("Cookie", credentials.cookies)
        .set("x-csrf-token", credentials.csrfToken)
        .set("x-expected-user-id", user.id)
        .timeout(8000);
      const readIdentity = (access) => request(app).get("/api/auth/me").set("Cookie", access);

      const locked = barrier();
      const secondStarted = barrier();
      const finishFirst = barrier();
      let queries = 0;
      const hook = "tf075-ordered-session-race";
      UserSession.addHook("beforeFind", hook, (options) => {
        if (options.lock && ++queries === 2) secondStarted.release();
      });
      UserSession.addHook("afterFind", hook, async (row, options) => {
        if (!options.lock || queries !== 1 || row?.id !== originalId) return;
        locked.release();
        await finishFirst.wait;
      });

      let winner;
      let loser;
      let responses;
      try {
        winner = mutate(first, original).then((response) => response);
        await Promise.race([locked.wait, winner.then(() => assert.fail("La primera operación no tomó el bloqueo"))]);
        loser = mutate(second, original).then((response) => response);
        await Promise.race([secondStarted.wait, loser.then(() => assert.fail("La segunda operación no intentó bloquear"))]);
        finishFirst.release();
        responses = await Promise.all([winner, loser]);
      } finally {
        finishFirst.release();
        await Promise.allSettled([winner, loser]);
        UserSession.removeHook("beforeFind", hook);
        UserSession.removeHook("afterFind", hook);
      }

      assert.deepEqual(responses.map(({ status }) => status), statuses);
      const rows = await UserSession.findAll({ where: { user_id: user.id } });
      assert.ok(rows.find(({ id }) => id === originalId)?.revoked_at instanceof Date);
      assert.equal(rows.find(({ id }) => id === independentId)?.revoked_at, null);
      assert.equal((await readIdentity(original.access)).status, 401);
      assert.equal((await readIdentity(independent.access)).status, 200);
      assert.equal((await mutate("refresh", original)).status, 401);

      if (first === "logout") {
        assert.deepEqual(rows.map(({ id }) => id).sort(), [originalId, independentId].sort());
        return;
      }

      // Si logout llegó segundo, su 204 no revoca la sucesora.
      const access = getCookie(responses[0], AUTH_COOKIE_NAME);
      const refresh = getCookie(responses[0], REFRESH_COOKIE_NAME);
      const csrf = getCookie(responses[0], CSRF_COOKIE_NAME);
      const nextId = sessionId(access);
      assert.deepEqual(rows.map(({ id }) => id).sort(), [originalId, independentId, nextId].sort());
      assert.equal(rows.find(({ id }) => id === nextId)?.revoked_at, null);
      assert.equal((await readIdentity(access)).status, 200);
      assert.equal((await mutate("refresh", {
        cookies: [access, refresh, csrf].join("; "),
        csrfToken: getCookieValue(csrf),
      })).status, 200);
    });
  });
}
