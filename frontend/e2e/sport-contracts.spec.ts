import { expect, test } from "@playwright/test";
import {
  isExerciseHistory,
  isPlanProgress,
  isWorkoutReferenceMap,
  isWorkoutSession,
} from "../src/types/sport.contracts";

const uuid = (suffix: string) => `00000000-0000-4000-8000-${suffix.padStart(12, "0")}`;

test("SPORT-CONTRACTS: acepta UUID, decimales históricos y campos opcionales", () => {
  expect(isExerciseHistory({
    id: uuid("1"), workout_exercise_id: uuid("2"), session_uuid: uuid("3"),
    set_number: 1, rpe: "7.5", weight_kg: "32.50",
  })).toBe(true);
  expect(isPlanProgress({
    planId: uuid("4"), daysPerCycle: 3, currentCycle: 1, nextDay: 1,
    days: [{ id: uuid("5"), name: "Día 1", dayNumber: 1, totalExercises: 1, progress: 0, isCompleted: false, advanced: false }],
    lastAdvancedAt: null, completedDays: 0, advancedDays: 0, lastCompletedAt: null,
    progress: 0, nextWorkout: null, activeSession: null,
  })).toBe(true);
  expect(isPlanProgress({})).toBe(false);
});

test("SPORT-CONTRACTS: acepta sesión válida y referencias anulables", () => {
  expect(isWorkoutSession({
    workoutSessionId: uuid("10"), sessionUuid: uuid("11"), workoutId: uuid("12"),
    cycleNumber: 1, dayNumber: 1, status: "active", version: "1", canWrite: true,
    startedAt: "2026-12-17T10:00:00.000Z", finishedAt: null, discardedAt: null,
    firstPerformedAt: null, lastPerformedAt: null, isFinished: false, isCompleted: false,
    advanced: false, advanceReason: "none", notes: [], registeredSetCount: 0,
    pendingPlannedSets: 1, pendingExercises: [uuid("13")], completedExercises: [],
    totalExercises: 1, progress: 0, registeredSets: [],
  })).toBe(true);
  expect(isWorkoutReferenceMap({
    [uuid("20")]: { setsFinishedAt: null, sets: [], commentFinishedAt: null, comment: null },
  })).toBe(true);
});

test("SPORT-CONTRACTS: rechaza identificadores numéricos y estados inválidos", () => {
  expect(isExerciseHistory({
    id: 1, workout_exercise_id: uuid("2"), session_uuid: uuid("3"), set_number: 1, rpe: 7,
  })).toBe(false);
  expect(isWorkoutSession({
    workoutSessionId: uuid("10"), sessionUuid: uuid("11"), workoutId: uuid("12"),
    status: "pending", version: "1", canWrite: true,
  })).toBe(false);
  expect(isPlanProgress({ activeSession: 1 })).toBe(false);
  expect(isWorkoutSession({ workoutSessionId: uuid("10"), sessionUuid: uuid("11"), workoutId: uuid("12"),
    status: "active", version: "1", canWrite: true })).toBe(false);
});

test("SPORT-CONTRACTS: rechaza decimales y referencias incompatibles", () => {
  expect(isExerciseHistory({ id: uuid("1"), workout_exercise_id: uuid("2"), session_uuid: uuid("3"), set_number: 1.2, rpe: 7 })).toBe(false);
  expect(isExerciseHistory({ id: uuid("1"), workout_exercise_id: uuid("2"), session_uuid: uuid("3"), set_number: 1, rpe: "7.x" })).toBe(false);
  expect(isWorkoutReferenceMap({ [uuid("20")]: { setsFinishedAt: null, sets: [{ set_number: 1, additional: false, rpe: 7 }], commentFinishedAt: null, comment: null } })).toBe(true);
  expect(isWorkoutReferenceMap({ invalid: { sets: [], setsFinishedAt: null, commentFinishedAt: null, comment: null } })).toBe(false);
});
