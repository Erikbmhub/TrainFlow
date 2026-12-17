import test from "node:test";
import assert from "node:assert/strict";

const { isExerciseHistory, isPlanProgress, isSessionProgress, isSportErrorResponse } =
  await import("../src/types/sport.types.ts");
const uuid = "550e8400-e29b-41d4-a716-446655440000";
const history = { id: uuid, workout_exercise_id: uuid, session_uuid: uuid, set_number: 1, weight_kg: "55.25", reps: 8, rpe: "7.5" };
const session = {
  workoutSessionId: uuid, sessionUuid: uuid, workoutId: uuid, cycleNumber: 1, dayNumber: 1, status: "active", version: "1", canWrite: true,
  startedAt: "2026-12-17T10:00:00.000Z", finishedAt: null, discardedAt: null, firstPerformedAt: null, lastPerformedAt: null,
  isFinished: false, isCompleted: false, advanced: false, advanceReason: "none", notes: [], registeredSetCount: 1,
  pendingPlannedSets: 0, pendingExercises: [], completedExercises: [uuid], totalExercises: 1, progress: 100, registeredSets: [history],
};

test("acepta UUID y decimales históricos como cadenas", () => {
  assert.equal(isExerciseHistory(history), true);
  assert.equal(isSessionProgress(session), true);
});
test("rechaza una versión que no sea cadena", () => assert.equal(isSessionProgress({ ...session, version: 1 }), false));
test("rechaza UUID inválidos y progreso incompleto", () => {
  assert.equal(isExerciseHistory({ ...history, id: "not-a-uuid" }), false);
  assert.equal(isPlanProgress({ planId: uuid, daysPerCycle: 3 }), false);
});
test("exige mensaje en errores deportivos", () => {
  assert.equal(isSportErrorResponse({ message: "No encontrado." }), true);
  assert.equal(isSportErrorResponse({ code: "NOT_FOUND", message: "No encontrado." }), true);
  assert.equal(isSportErrorResponse({ code: 404, message: "No encontrado." }), false);
  assert.equal(isSportErrorResponse({ code: "PLAN_NOT_FOUND", message: "No encontrado." }), false);
  assert.equal(isSportErrorResponse({ code: "NOT_FOUND" }), false);
});

test("acepta progreso completo y campos opcionales o anulables", () => {
  const day = { id: uuid, name: "Día 1", dayNumber: 1, totalExercises: 1, progress: 0, isCompleted: false, advanced: false };
  assert.equal(isPlanProgress({
    planId: uuid, daysPerCycle: 3, currentCycle: 1, nextDay: 1, days: [day],
    lastAdvancedAt: null, completedDays: 0, advancedDays: 0, lastCompletedAt: null,
    progress: 0, nextWorkout: day, activeSession: null,
  }), true);
  assert.equal(isExerciseHistory({ ...history, weight_kg: null, reps: null, duration_seconds: null, distance_meters: null }), true);
  assert.equal(isSessionProgress({ ...session, finishedAt: null, discardedAt: null, prescription: {} }), true);
});

test("rechaza incompatibilidades reales sin modificar entradas vÃ¡lidas", () => {
  const original = structuredClone(history);
  assert.equal(isExerciseHistory({ ...history, set_number: 1.5 }), false);
  assert.equal(isExerciseHistory({ ...history, rpe: "7.x" }), false);
  assert.equal(isSessionProgress({ ...session, notes: [{ workoutExerciseId: uuid, comment: 1 }] }), false);
  assert.deepEqual(history, original);
});
