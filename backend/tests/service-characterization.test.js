import test, { after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

import { OFFLINE_DATABASE_URL } from "./helpers/test-database-urls.js";

process.env.NODE_ENV = "test";
process.env.DATABASE_URL = OFFLINE_DATABASE_URL;

const { sequelize } = await import("../src/config/database.js");
const { User, TrainingPlan, Workout, WorkoutExercise, WorkoutSession, ExerciseHistory } =
  await import("../src/models/associations.js");
const { registerSet } = await import("../src/services/workout.service.js");
const { startSession } = await import("../src/services/workout-session.service.js");

after(() => sequelize.close());

test("registerSet conserva el orden lockExecution y propaga transaction", async t => {
  const owner = randomUUID();
  const plan = { id: randomUUID(), user_id: owner, status: "active" };
  const workout = { id: randomUUID(), plan };
  const sessionUuid = randomUUID();
  const slot = {
    id: randomUUID(),
    sets: 1,
    workout,
    exercise: { tracking_type: "reps" },
  };
  const execution = {
    id: randomUUID(),
    workout_id: workout.id,
    status: "active",
    cycle_number: 1,
    session_uuid: sessionUuid,
    version: "1",
    update: async patch => Object.assign(execution, patch),
    getRecords: async ({ transaction }) => {
      assert.equal(transaction, tx);
      return [];
    },
    getNotes: async ({ transaction }) => {
      assert.equal(transaction, tx);
      return [];
    },
  };
  const tx = { LOCK: { UPDATE: "UPDATE" } };
  const calls = [];
  const mark = (name, options, locked = false) => {
    assert.equal(options.transaction, tx);
    if (locked) assert.equal(options.lock, tx.LOCK.UPDATE);
    calls.push(name);
  };

  t.mock.method(sequelize, "transaction", async callback => callback(tx));
  t.mock.method(User, "findByPk", async (_id, options) => {
    mark("user", options, true);
    return { id: owner };
  });
  t.mock.method(WorkoutExercise, "findByPk", async (_id, options) => {
    mark("exercise-lookup", options);
    return slot;
  });
  t.mock.method(TrainingPlan, "findOne", async (_options) => {
    mark("plan", _options, true);
    return plan;
  });
  t.mock.method(Workout, "findOne", async (_options) => {
    mark("workout", _options, true);
    return workout;
  });
  t.mock.method(WorkoutSession, "findOne", async (_options) => {
    mark("session", _options, true);
    return execution;
  });
  t.mock.method(WorkoutExercise, "findOne", async (_options) => {
    mark("exercise-lock", _options, true);
    return slot;
  });
  t.mock.method(ExerciseHistory, "create", async (_data, options) => {
    mark("history-create", options);
    return {
      execution,
      toJSON: () => ({ id: randomUUID(), workout_exercise_id: slot.id, set_number: 1, reps: 8, rpe: 7 }),
    };
  });
  t.mock.method(WorkoutExercise, "findAll", async options => {
    mark("summary-exercises", options);
    return [slot];
  });

  await registerSet(slot.id, { session_uuid: sessionUuid, set_number: 1, reps: 8, rpe: 7 }, owner);
  assert.deepEqual(calls, [
    "user", "exercise-lookup", "plan", "workout", "session", "exercise-lock",
    "history-create", "summary-exercises",
  ]);
});

test("startSession distingue la lectura inicial de los locks de lockParents", async t => {
  const owner = randomUUID();
  const plan = { id: randomUUID(), user_id: owner, status: "active", days_per_cycle: 3 };
  const workout = { id: randomUUID(), plan_id: plan.id, day_number: 1 };
  const exercises = [{ id: randomUUID(), sets: 1, exercise: { name: "Sentadilla" } }];
  const tx = { LOCK: { UPDATE: "UPDATE" } };
  const calls = [];
  let sessionReads = 0;
  const mark = (name, options, locked = false) => {
    assert.equal(options.transaction, tx);
    if (locked) assert.equal(options.lock, tx.LOCK.UPDATE);
    calls.push(name);
  };
  t.mock.method(sequelize, "transaction", async callback => callback(tx));
  t.mock.method(Workout, "findByPk", async (_id, options) => {
    mark("workout-reference", options);
    return workout;
  });
  t.mock.method(User, "findByPk", async (_id, options) => {
    mark("user", options, true);
    return { id: owner };
  });
  t.mock.method(TrainingPlan, "findOne", async options => {
    mark("plan", options, true);
    return plan;
  });
  t.mock.method(Workout, "findOne", async options => {
    mark("workout-lock", options, true);
    return workout;
  });
  t.mock.method(WorkoutSession, "findOne", async options => {
    mark("session-check", options, sessionReads < 2);
    sessionReads += 1;
    return null;
  });
  t.mock.method(Workout, "findAll", async options => {
    mark("days", options);
    return [{ day_number: 1 }, { day_number: 2 }, { day_number: 3 }];
  });
  t.mock.method(WorkoutExercise, "findAll", async options => {
    mark("exercises", options);
    return exercises;
  });
  t.mock.method(WorkoutSession, "create", async (_data, options) => {
    mark("session-create", options);
    return {
      id: randomUUID(), session_uuid: randomUUID(), workout_id: workout.id,
      cycle_number: 1, status: "active", version: "1", started_at: new Date(),
      getRecords: async () => [], getNotes: async () => [],
    };
  });

  await startSession(workout.id, owner, randomUUID());
  assert.deepEqual(calls, [
    "workout-reference", "user", "plan", "workout-lock", "session-check",
    "session-check", "session-check", "days", "exercises", "session-create",
  ]);
});
