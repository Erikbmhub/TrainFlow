import test, { after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";
import request from "supertest";
import { OFFLINE_DATABASE_URL } from "./helpers/test-database-urls.js";
import { cursor, progressOf, decideClosure, validateSetNumber } from "../src/services/workout-session.domain.ts";
import migration from "../migrations/20261214120000-create-workout-sessions.cjs";

process.env.NODE_ENV = "test";
process.env.DATABASE_URL = OFFLINE_DATABASE_URL;
process.env.JWT_SECRET = randomUUID();
const { default: app } = await import("../src/app.js");
const { sequelize } = await import("../src/config/database.js");
const { User, UserSession, WorkoutSession, Workout, TrainingPlan, WorkoutExercise } =
  await import("../src/models/associations.js");
const { AUTH_COOKIE_NAME } = await import("../src/services/auth.service.js");
after(() => sequelize.close());

const exercises = [{ id: "a", sets: 2 }, { id: "b", sets: 1 }];
const series = n => ({ workout_exercise_id: "a", set_number: n });
const active = { status: "active", version: "2", registeredSetCount: 1, isCompleted: false };
const input = { expectedVersion: "2", confirmPartial: true };

test("Progreso por posiciones planificadas, sin sumar huecos, repeticiones ni extras", () => {
  assert.equal(progressOf(exercises, []).progress, 0);
  assert.equal(progressOf(exercises, [series(1), series(1), series(3)]).progress, 0);
  const records = [series(2), series(1)];
  assert.equal(progressOf(exercises, records).progress, 50);
  assert.equal(progressOf(exercises, [...records, { workout_exercise_id: "b", set_number: 1 }]).progress, 100);
});

for (const days of [3, 4]) {
  test("Avance del ciclo de " + days + " días", () => {
    let point = cursor(days);
    for (let i = 1; i <= days; i++) {
      assert.deepEqual(point, { currentCycle: 1, nextDay: i });
      point = cursor(days, point.currentCycle, point.nextDay);
    }
    assert.deepEqual(point, { currentCycle: 2, nextDay: 1 });
  });
}

test("Cierre completo o parcial, confirmación y repetición con versión anterior", () => {
  const full = { ...active, isCompleted: true };
  assert.equal(decideClosure(full, "finished", { ...input, confirmPartial: false }), "finish");
  assert.throws(() => decideClosure(active, "finished", { expectedVersion: "2" }), { code: "PARTIAL_CONFIRMATION_REQUIRED" });
  assert.equal(decideClosure(active, "finished", input), "finish");
  assert.equal(decideClosure({ ...active, status: "finished", version: "3" }, "finished", input), null);
  assert.throws(() => decideClosure({ ...active, version: "3" }, "finished", input), { code: "SESSION_VERSION_CONFLICT" });
  assert.throws(() => decideClosure(active, "discarded", input), { code: "SESSION_NOT_EMPTY" });
});

test("Vacío exige descarte confirmado, las notas permiten conservar sin avanzar", () => {
  const empty = { ...active, registeredSetCount: 0 };
  assert.throws(() => decideClosure(empty, "finished", input), { code: "EMPTY_SESSION" });
  assert.throws(() => decideClosure(empty, "discarded", input), { code: "INVALID_CONFIRMATION" });
  assert.equal(decideClosure(empty, "discarded", { ...input, confirmDiscard: true }), "none");
  assert.equal(decideClosure(empty, "finished", input, true), "none");
});

test("La migración se detiene antes del DDL si cualquier tabla contiene filas (interfaz simulada)", async () => {
  for (const direction of ["up", "down"]) {
    for (const name of ["training_plans", "workouts", "workout_exercises", "exercise_history",
      ...(direction === "down" ? ["workout_sessions"] : [])]) {
      const tx = {};
      const db = { sequelize: {
        transaction: fn => fn(tx),
        query: async (sql, options) => {
          assert.equal(options.transaction, tx);
          assert.match(sql, /^(LOCK TABLE|SELECT 1 FROM)/);
          return [sql.startsWith("SELECT 1 FROM " + name + " ") ? [{}] : []];
        },
      } };
      await assert.rejects(migration[direction](db), new RegExp("Hay registros en " + name));
    }
  }
});

const owner = randomUUID();
const sid = randomUUID();
const workoutId = randomUUID();
const executionId = randomUUID();
const start = "/api/workouts/" + workoutId + "/sessions";
const path = "/api/workout-sessions/" + executionId;
function auth(t, revoked = false) {
  t.mock.method(UserSession, "findOne", async () => revoked ? null : UserSession.build({ id: sid }));
  t.mock.method(User, "findByPk", async () => User.build({
    id: owner, username: "Demo", role: "admin", subscription_type: "free", is_active: true,
  }));
  const token = jwt.sign({ sub: owner, sid }, process.env.JWT_SECRET, {
    algorithm: "HS256", issuer: "trainflow-api", audience: "trainflow-web", expiresIn: 60,
  });
  return (method, url) => request(app)[method](url)
    .set("Cookie", AUTH_COOKIE_NAME + "=" + token + "; trainflow_csrf=test")
    .set("x-csrf-token", "test");
}

test("Rechaza la sesión revocada antes de leer la ejecución", async t => {
  await auth(t, true)("get", path).expect(401);
});

test("CSRF obligatorio en las tres escrituras e identidad esperada en lectura y escritura", async t => {
  const send = auth(t);
  for (const url of [start, path + "/finish", path + "/discard"]) {
    await send("post", url).unset("x-csrf-token").expect(403);
    const res = await send("post", url).set("x-expected-user-id", randomUUID()).expect(409);
    assert.equal(res.body.code, "SESSION_IDENTITY_CHANGED");
  }
  await send("get", path).set("x-expected-user-id", randomUUID()).expect(409);
});

test("Rechaza campos de propietario, versiones no decimales y confirmaciones ambiguas", async t => {
  const send = auth(t);
  await send("post", start).send({ session_uuid: randomUUID(), user_id: owner }).expect(400);
  await send("post", path + "/discard").send({ expectedVersion: "1", confirmDiscard: "true" }).expect(400);
  for (const version of [1, "0", "01", "9223372036854775808", []])
    await send("post", path + "/finish").send({ ...input, expectedVersion: version }).expect(400);
});

test("Incluso admin consulta por propietario y recibe 404 para una ejecución ajena", async t => {
  const send = auth(t);
  t.mock.method(sequelize, "transaction", async (_, fn) => fn({}));
  const lookup = t.mock.method(WorkoutSession, "findOne", async () => null);
  await send("get", path).expect(404);
  assert.deepEqual(lookup.mock.calls[0].arguments[0].where, { id: executionId, user_id: owner });
});

test("Inicio explícito, repetición y recuperación sin series con persistencia simulada", async t => {
  const send = auth(t);
  const plan = { id: randomUUID(), status: "active", days_per_cycle: 3 };
  const workout = { id: workoutId, plan_id: plan.id, day_number: 1 };
  let saved;
  t.mock.method(sequelize, "transaction", async (...args) => args.at(-1)({ LOCK: { UPDATE: "UPDATE" } }));
  t.mock.method(TrainingPlan, "findOne", async () => plan);
  t.mock.method(Workout, "findByPk", async () => workout);
  t.mock.method(Workout, "findOne", async () => workout);
  t.mock.method(Workout, "findAll", async () => [1,2,3].map(day_number => ({ day_number })));
  t.mock.method(WorkoutExercise, "findAll", async () => exercises);
  t.mock.method(WorkoutSession, "findOne", async () => saved);
  const create = t.mock.method(WorkoutSession, "create", async data => {
    saved = WorkoutSession.build(data);
    Object.assign(saved, { workout, plan, getNotes: async () => [], getRecords: async () => [] });
    return saved;
  });
  const body = { session_uuid: randomUUID() };
  const response = await send("post", start).send(body).expect(201);
  assert.equal(response.body.registeredSetCount, 0);
  assert.equal(response.body.version, "1");
  await send("post", start).send(body).expect(200);
  assert.equal(create.mock.callCount(), 1);
  const result = await send("get", "/api/workout-sessions/" + saved.id).expect(200);
  assert.deepEqual(result.body, response.body);
});

test("Cierre parcial por HTTP y reintento conservan versión, fecha y avance (ORM simulado)", async t => {
  const send = auth(t);
  const plan = { id: randomUUID(), status: "active", days_per_cycle: 3 };
  const workouts = [1, 2, 3].map(day_number => ({
    id: day_number === 1 ? workoutId : randomUUID(), day_number, workoutExercises: exercises,
  }));
  const records = [{ performed_at: new Date(), toJSON: () => series(1) }];
  const row = {
    id: executionId, workout_id: workoutId, plan_id: plan.id, cycle_number: 1,
    version: "2", status: "active", session_uuid: randomUUID(), started_at: new Date(),
    advance_reason: "none", workout: workouts[0], records, getNotes: async () => [], getRecords: async () => records,
    update: async patch => Object.assign(row, patch),
  };
  const update = t.mock.method(row, "update");
  t.mock.method(sequelize, "transaction", async fn => fn({ LOCK: { UPDATE: "UPDATE" } }));
  t.mock.method(sequelize, "query", async () => [{ completed: null }]);
  t.mock.method(TrainingPlan, "findOne", async () => plan);
  t.mock.method(Workout, "findOne", async () => workouts[0]);
  t.mock.method(Workout, "findAll", async () => workouts);
  t.mock.method(WorkoutExercise, "findAll", async () => exercises);
  t.mock.method(WorkoutSession, "findAll", async () => [row]);
  t.mock.method(WorkoutSession, "findOne", async ({ where }) =>
    where.advance_reason && row.advance_reason !== "finish" ? null : row);
  const finish = body => send("post", path + "/finish").send(body);
  await finish({ ...input, expectedVersion: "1" }).expect(409);
  await finish({ ...input, confirmPartial: false }).expect(409);
  const closed = await finish(input).expect(200);
  assert.equal(closed.body.session.progress, 0);
  assert.equal(closed.body.session.isFinished, true);
  assert.equal(closed.body.session.version, "3");
  assert.equal(closed.body.planProgress.nextDay, 2);
  assert.deepEqual((await finish(input).expect(200)).body, closed.body);
  assert.equal(update.mock.callCount(), 1);
});

test("Series adicionales: orden, huecos, duplicados y límite por ejercicio", () => {
  const numbers = [1, 2];
  const rejects = (n, code) => assert.throws(() => validateSetNumber(3, n, numbers), { code });
  rejects(4, "PLANNED_SETS_INCOMPLETE");
  numbers.push(3);
  rejects(5, "INVALID_EXTRA_SET_NUMBER");
  for (let n = 4; n <= 13; n++) {
    validateSetNumber(3, n, numbers);
    numbers.push(n);
  }
  rejects(14, "EXTRA_SET_LIMIT_REACHED");
  numbers.splice(4, 1);
  rejects(6, "SET_ALREADY_EXISTS");
  validateSetNumber(3, 5, numbers);
  numbers.splice(1, 1);
  rejects(5, "PLANNED_SETS_INCOMPLETE");
  validateSetNumber(3, 2, numbers);
});
