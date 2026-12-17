import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { DatabaseError, UniqueConstraintError } from "sequelize";
import { OFFLINE_DATABASE_URL } from "./helpers/test-database-urls.js";
import { SportError } from "../src/errors/sport-error.ts";

process.env.NODE_ENV = "test";
process.env.DATABASE_URL = OFFLINE_DATABASE_URL;
const { sequelize } = await import("../src/config/database.js");
const { User, TrainingPlan, Workout, WorkoutExercise, WorkoutSession, ExerciseHistory, Exercise } =
  await import("../src/models/associations.js");
const service = await import("../src/services/workout.service.js");
const controller = await import("../src/controllers/workout.controller.ts");

const owner = randomUUID();
const id = randomUUID();
const data = { session_uuid: randomUUID(), set_number: 1, reps: 8, rpe: 7 };

beforeEach(t => {
  const connection = t.mock.method(sequelize.connectionManager, "getConnection", async () => {
    throw new Error("Conexión prohibida durante la prueba");
  });
  t.after(() => assert.equal(connection.mock.callCount(), 0));
});

for (const [operation, model, code] of [
  ["getWorkoutById", Workout, "WORKOUT_NOT_FOUND"],
  ["getWorkoutExerciseById", WorkoutExercise, "WORKOUT_EXERCISE_NOT_FOUND"],
  ["getExerciseHistory", WorkoutExercise, "WORKOUT_EXERCISE_NOT_FOUND"],
  ["getGlobalExerciseHistory", Exercise, "EXERCISE_NOT_FOUND"],
]) {
  test(operation + " identifica el recurso ausente mediante " + code, async t => {
    t.mock.method(model, "findByPk", async () => null);
    await assert.rejects(service[operation](id, owner), error =>
      error instanceof SportError && error.code === code);
  });
}

function prepareRegistration(t, trackingType = "reps") {
  const tx = { LOCK: { UPDATE: "UPDATE" } };
  const plan = { id: randomUUID(), user_id: owner, status: "active" };
  const workout = { id: randomUUID(), plan };
  const slot = { id, workout, exercise: { tracking_type: trackingType }, sets: 3 };
  const row = { id: randomUUID(), workout_id: workout.id, status: "active" };
  t.mock.method(User, "findByPk", async () => ({ id: owner }));
  t.mock.method(WorkoutExercise, "findByPk", async () => slot);
  t.mock.method(TrainingPlan, "findOne", async () => plan);
  t.mock.method(Workout, "findOne", async () => workout);
  t.mock.method(WorkoutSession, "findOne", async () => row);
  t.mock.method(WorkoutExercise, "findOne", async () => slot);
  const transaction = t.mock.method(sequelize, "transaction", async callback => callback(tx));
  return { tx, transaction };
}

test("Un tipo de registro desconocido conserva el error de dominio de métricas", async t => {
  prepareRegistration(t, "unknown");
  await assert.rejects(service.registerSet(id, data, owner), error =>
    error instanceof SportError && error.code === "INVALID_METRICS" &&
    error.message === "Tipo de registro no válido.");
});

const constraint = "eh_session_slot_uq";
const parent = Object.assign(new Error("detalle interno"), { sql: "SQL privado", constraint });

test("La transacción recibe la restricción original antes de traducir la serie duplicada", async t => {
  const { tx, transaction } = prepareRegistration(t);
  const failure = new UniqueConstraintError({ parent });
  let original;
  transaction.mock.mockImplementation(async callback => {
    try {
      return await callback(tx);
    } catch (error) {
      original = error;
      throw error;
    }
  });
  t.mock.method(ExerciseHistory, "create", async (_values, options) => {
    assert.equal(options.transaction, tx);
    throw failure;
  });
  await assert.rejects(service.registerSet(id, data, owner), error =>
    error instanceof SportError && error.code === "SET_ALREADY_EXISTS");
  assert.equal(original, failure);
});

for (const [label, failure] of [
  ["otra restricción única", new UniqueConstraintError({
    parent: Object.assign(new Error("detalle interno"), { constraint: "exercise_history_pkey" }),
  })],
  ["otro error SQL con el mismo índice", new DatabaseError(parent)],
  ["texto histórico de tipo", new Error("Tipo de registro no válido.")],
  ["prefijo histórico de campo", new Error("El campo privado contiene datos internos.")],
]) {
  test("Registro de series conserva el 500 seguro ante " + label, async t => {
    prepareRegistration(t);
    const insert = t.mock.method(ExerciseHistory, "create", async () => { throw failure; });
    const log = t.mock.method(console, "error", () => {});
    const req = { params: { id }, user: { id: owner }, body: data };
    const res = {
      status(status) { this.statusCode = status; return this; },
      json(body) { this.body = body; },
    };
    await controller.registerSet(req, res);
    assert.equal(insert.mock.callCount(), 1);
    assert.equal(res.statusCode, 500);
    assert.deepEqual(res.body, { message: "Error al registrar la serie." });
    assert.deepEqual(log.mock.calls.map(call => call.arguments), [["Error inesperado al registrar la serie."]]);
  });
}
