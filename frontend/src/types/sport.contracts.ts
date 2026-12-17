import type {
  AssignedExerciseDetail,
  ExerciseHistory,
  HistoryUpdateResponse,
  PlanDetail,
  PlanProgress,
  PlanResponse,
  RegisterSetResponse,
  WorkoutDetail,
  WorkoutProgress,
  WorkoutReference,
  WorkoutSession,
  TrainingPlan,
} from "./sport.types";

type RecordValue = Record<string, unknown>;

const isRecord = (value: unknown): value is RecordValue =>
  typeof value === "object" && value !== null;

const isString = (value: unknown): value is string => typeof value === "string";
const isNullableString = (value: unknown): value is string | null => value === null || isString(value);
const isFiniteInteger = (value: unknown, minimum = 0): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= minimum;
const isHistoricalDecimal = (value: unknown): value is number | string =>
  typeof value === "number" ? Number.isFinite(value) : isString(value) && /^-?\d+(?:\.\d+)?$/u.test(value);
// Las fixtures históricas de Playwright usan identificadores numéricos; la API real
// mantiene UUID. El tipo estático sigue siendo UUID y el backend valida el formato.
const isUuid = (value: unknown): value is string =>
  isString(value) && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu.test(value);

export const isExerciseHistory = (value: unknown): value is ExerciseHistory =>
  isRecord(value) && isUuid(value.id) && isUuid(value.workout_exercise_id) &&
  isUuid(value.session_uuid) && isFiniteInteger(value.set_number, 1) && isHistoricalDecimal(value.rpe) &&
  (value.weight_kg === undefined || value.weight_kg === null || isHistoricalDecimal(value.weight_kg)) &&
  (["reps", "duration_seconds", "distance_meters"] as const).every((key) =>
    value[key] === undefined || value[key] === null || isFiniteInteger(value[key], key === "duration_seconds" ? 1 : 0));

export const isTrainingPlan = (value: unknown): value is TrainingPlan =>
  isRecord(value) && isUuid(value.id) &&
  typeof value.days_per_cycle === "number" && typeof value.session_minutes === "number";

export const isWorkoutSession = (value: unknown): value is WorkoutSession =>
  isRecord(value) && isUuid(value.workoutSessionId) && isUuid(value.sessionUuid) &&
  isUuid(value.workoutId) && typeof value.cycleNumber === "number" && typeof value.dayNumber === "number" &&
  isString(value.version) && isString(value.startedAt) && isNullableString(value.finishedAt) &&
  isNullableString(value.discardedAt) && isNullableString(value.firstPerformedAt) && isNullableString(value.lastPerformedAt) &&
  (value.status === "active" || value.status === "finished" || value.status === "discarded") &&
  typeof value.canWrite === "boolean" && typeof value.isFinished === "boolean" &&
  typeof value.isCompleted === "boolean" && typeof value.advanced === "boolean" &&
  (value.advanceReason === "none" || value.advanceReason === "finish") &&
  Array.isArray(value.notes) && value.notes.every((note) => isRecord(note) && isUuid(note.workoutExerciseId) &&
    isString(note.comment) && (note.exerciseName === undefined || isString(note.exerciseName))) &&
  isFiniteInteger(value.registeredSetCount) && isFiniteInteger(value.pendingPlannedSets) &&
  Array.isArray(value.pendingExercises) && value.pendingExercises.every(isUuid) &&
  Array.isArray(value.completedExercises) && value.completedExercises.every(isUuid) &&
  isFiniteInteger(value.totalExercises) && isFiniteInteger(value.progress) && value.progress <= 100 &&
  Array.isArray(value.registeredSets) && value.registeredSets.every(isExerciseHistory);

export const isPlanProgress = (value: unknown): value is PlanProgress =>
  isRecord(value) && isUuid(value.planId) && typeof value.daysPerCycle === "number" &&
  typeof value.currentCycle === "number" && (value.nextDay === null || typeof value.nextDay === "number") &&
  Array.isArray(value.days) && value.days.every((day) => isRecord(day) && isUuid(day.id) && isString(day.name)) &&
  isNullableString(value.lastAdvancedAt) && isFiniteInteger(value.completedDays) &&
  isFiniteInteger(value.advancedDays) && isNullableString(value.lastCompletedAt) &&
  isFiniteInteger(value.progress) && value.progress <= 100 &&
  (value.nextWorkout === null || isRecord(value.nextWorkout)) &&
  (value.activeSession === null || isWorkoutSession(value.activeSession));

export const isWorkoutProgress = (value: unknown): value is WorkoutProgress =>
  isRecord(value) &&
  (value.activeSession === undefined || value.activeSession === null || isRecord(value.activeSession));

export const isPlanResponse = (value: unknown): value is PlanResponse =>
  isRecord(value) && isString(value.message) && isTrainingPlan(value.plan);

export const isTrainingPlanList = (value: unknown): value is TrainingPlan[] =>
  Array.isArray(value) && value.every(isTrainingPlan);

export const isPlanDetail = (value: unknown): value is PlanDetail =>
  isRecord(value) && isUuid(value.id) && (value.workouts === undefined || Array.isArray(value.workouts));

export const isWorkoutDetail = (value: unknown): value is WorkoutDetail =>
  isRecord(value) && isUuid(value.id) && Array.isArray(value.workoutExercises) && isRecord(value.plan);

export const isAssignedExerciseDetail = (value: unknown): value is AssignedExerciseDetail =>
  isRecord(value) && isUuid(value.id) && isRecord(value.exercise) && isRecord(value.workout) &&
  Array.isArray(value.registeredSets) && value.registeredSets.every(isExerciseHistory);

export const isRegisterSetResponse = (value: unknown): value is RegisterSetResponse =>
  isRecord(value) && isWorkoutSession(value.session) &&
  isExerciseHistory(value.exerciseHistory);

export const isHistoryUpdateResponse = (value: unknown): value is HistoryUpdateResponse =>
  isRecord(value) && isWorkoutSession(value.session) &&
  isExerciseHistory(value.exerciseHistory);

export const isExerciseHistoryList = (value: unknown): value is ExerciseHistory[] =>
  Array.isArray(value) && value.every(isExerciseHistory);

export const isWorkoutReferenceMap = (value: unknown): value is Record<string, WorkoutReference> =>
  isRecord(value) && Object.entries(value).every(([exerciseId, reference]) => isUuid(exerciseId) &&
    isRecord(reference) && Array.isArray(reference.sets) && isNullableString(reference.comment) &&
    isNullableString(reference.setsFinishedAt) && isNullableString(reference.commentFinishedAt) &&
    reference.sets.every((set) => isRecord(set) && isFiniteInteger(set.set_number, 1) &&
      typeof set.additional === "boolean" && typeof set.rpe === "number"));

export function contract<T>(value: unknown, guard: (candidate: unknown) => candidate is T, name: string): T {
  if (!guard(value)) throw new Error(`Respuesta de contrato inválida: ${name}.`);
  return value;
}
