import { after, test } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import jwt from "jsonwebtoken";
import { LOCAL_TEST_DATABASE_URL } from "./helpers/test-database-urls.js";
import { hashCsrfToken } from "../src/utils/family-csrf.ts";

process.env.DATABASE_URL = LOCAL_TEST_DATABASE_URL;
process.env.JWT_SECRET = "preview-test-secret-with-at-least-32-characters";
process.env.FRONTEND_URL = "http://localhost:5173";
delete process.env.ALPHA_WEB_DIR;
delete process.env.SPORT_V2_PREVIEW_LOCAL;
process.env.NODE_ENV = "development";
const { default: disabledApp } = await import("../src/app.js");
process.env.SPORT_V2_PREVIEW_LOCAL = "1";
process.env.NODE_ENV = "production";
const { default: productionApp } = await import("../src/app.js?preview-production");
process.env.NODE_ENV = "development";
const { default: app } = await import("../src/app.js?preview-local");
const { sequelize } = await import("../src/config/database.js");
const { User, UserSession } = await import("../src/models/associations.js");
after(() => sequelize.close());

const path = "/api/sport/v2/preview";
const origin = process.env.FRONTEND_URL;
const userId = "00000000-0000-4000-8000-000000000001";
const sessionId = "00000000-0000-4000-8000-000000000002";
const csrf = "preview-local-family-token";
const selection = { objective: "cuerpo_griego", level: "intermediate", profile: { kind: "neutral" }, minutes: 60, sessions: 4 };
const token = jwt.sign({ sid: sessionId }, process.env.JWT_SECRET, {
  subject: userId, issuer: "trainflow-api", audience: "trainflow-web", expiresIn: "5m",
});
const local = () => request(app).post(path).set("Origin", origin);
const signed = (csrfValue = csrf) => local().set("Cookie", `trainflow_access=${token}; trainflow_csrf=${csrfValue}`)
  .set("x-csrf-token", csrfValue);

test("E.2 no monta el endpoint por defecto ni en producción aunque se configure la bandera", async () => {
  await request(disabledApp).post(path).set("Origin", origin).send(selection).expect(404);
  await request(productionApp).post(path).set("Origin", origin).send(selection).expect(404);
});

test("E.2 conserva seguridad, diferencia escenarios y calcula D.3 sin escrituras", async (t) => {
  t.mock.method(UserSession, "findOne", async () => ({
    get: (name) => ({ id: sessionId, csrf_bound: true, csrfFamilyHash: hashCsrfToken(csrf) })[name],
  }));
  t.mock.method(User, "findByPk", async () => ({
    get: (name) => ({ id: userId, username: "Demo", role: "user", subscription_type: "free", is_active: true })[name],
  }));
  t.mock.method(sequelize, "query", async () => assert.fail("La previsualización no debe acceder a datos deportivos"));
  t.mock.method(sequelize, "transaction", async () => assert.fail("La previsualización no debe escribir"));

  await request(app).post(path).send(selection).expect(403);
  await local().set("Host", "public.example").send(selection).expect(403);
  await local().send(selection).expect(401).expect("Cache-Control", "no-store");
  await signed("otro-token").send(selection).expect(403);
  await signed().set("x-expected-user-id", sessionId).send(selection).expect(409);
  await signed().send({ ...selection, maxAttempts: 100000 }).expect(400);
  await signed().send({ ...selection, profile: { kind: "custom", emphasis: ["desconocido"] } })
    .expect(400).expect(({ body }) => assert.equal(body.diagnostics[0].code, "UNKNOWN_REGION"));
  await signed().set("Content-Type", "application/json").send("{").expect(400);
  await signed().send({ padding: "x".repeat(4200) }).expect(413);
  const unavailable = await signed().send({ ...selection, objective: "strength", sessions: 6 }).expect(200);
  assert.equal(unavailable.body.status, "SCENARIO_UNAVAILABLE");
  assert.equal(unavailable.body.journeys, undefined);
  const responses = await Promise.all([signed().send(selection), signed().send(selection)]);
  assert.deepEqual(responses.map(({ status }) => status).sort((a, b) => a - b), [200, 429]);
  assert.equal(responses.find(({ status }) => status === 429).body.code, "PREVIEW_BUSY");
  const { body, headers } = responses.find(({ status }) => status === 200);
  assert.equal(headers["cache-control"], "no-store");
  assert.equal(body.status, "FEASIBLE");
  assert.equal(body.optimality, "PROVEN_OPTIMAL");
  assert.equal(body.operationallyAuthorized, false);
  assert.equal(body.persistableAsPlan, false);
  assert.deepEqual(body.journeys.map(({ id, durationSeconds }) => [id, durationSeconds]),
    [["A1", 2550], ["A2", 1800], ["A3", 2430], ["A4", 1800]]);
  const [bench, , technical] = body.journeys[0].exercises;
  assert.equal(bench.name, "Press de banca con barra");
  assert.equal(bench.targetRpe.value, 7);
  assert.equal(technical.method, "technical");
  assert.equal(technical.targetRpe, undefined);
  assert.doesNotMatch(JSON.stringify(body), /snapshotRef|journeySchedule|eligibilityEvidence|occurrenceId/);
  // Acorta solo la alarma del worker: se ejecutan terminate y exit reales.
  const setTimeoutOriginal = globalThis.setTimeout;
  const timeout = t.mock.method(globalThis, "setTimeout", (callback, delay, ...args) =>
    setTimeoutOriginal(callback, delay === 5000 ? 0 : delay, ...args));
  try {
    await signed().send(selection).expect(503).expect(({ body: expired }) => {
      assert.equal(expired.code, "PREVIEW_TIMEOUT");
      assert.equal(expired.journeys, undefined);
    });
  } finally {
    timeout.mock.restore();
  }
  await signed().send(selection).expect(200).expect(({ body: retried }) => {
    assert.equal(retried.status, "FEASIBLE");
    assert.equal(retried.journeys.length, 4);
  });
  for (let attempt = 0; attempt < 3; attempt++) await signed().send({}).expect(400);
  await signed().send({}).expect(429).expect(({ body: limited }) => {
    assert.equal(limited.code, "PREVIEW_RATE_LIMITED");
  });
});
