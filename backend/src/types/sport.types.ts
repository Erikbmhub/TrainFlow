import type { SportErrorCode } from "../errors/sport-error.ts";

export type UUID = string;
export type ExecutionStatus = "active" | "finished" | "discarded";
export type AdvanceReason = "none" | "finish";
export type HistoricalDecimal = number | string;
export type MetricName = "weight_kg" | "reps" | "duration_seconds" | "distance_meters" | "rpe";
export type PublicSportErrorCode = Exclude<SportErrorCode,
  | "PLAN_NOT_FOUND" | "ACTIVE_PLAN_EXISTS" | "PLAN_STATUS_CHANGE_NOT_ALLOWED"
  | "WORKOUT_NOT_FOUND" | "WORKOUT_EXERCISE_NOT_FOUND" | "EXERCISE_NOT_FOUND"
  | "EXERCISE_HISTORY_NOT_FOUND" | "TEMPLATE_INCOMPATIBLE"
>;

export type TrainingLevel = "beginner" | "intermediate" | "expert";
export type TrainingGender = "male" | "female";
export type TrainingGoal = "strength" | "hybrid";
export type PlanStatus = "active" | "paused" | "completed" | "abandoned";
export type DaysPerCycle = 3 | 4 | 5 | 6;
export type SessionMinutes = 60 | 90;

export interface CreatePlanInput {
  level?: TrainingLevel;
  gender: TrainingGender;
  goal: TrainingGoal;
  days_per_cycle: DaysPerCycle;
  session_minutes: SessionMinutes;
}
export interface UpdatePlanStatusInput { status: PlanStatus; }
export interface StartSessionInput { session_uuid: UUID; }
export interface CloseSessionInput {
  expectedVersion: string;
  confirmPartial?: boolean;
  confirmDiscard?: boolean;
}
export interface NoteInput { comment: string; }
export interface SetInput {
  session_uuid: UUID;
  set_number: number;
  weight_kg?: number | null;
  reps?: number | null;
  duration_seconds?: number | null;
  distance_meters?: number | null;
  rpe: number;
}
export type HistoryPatchInput = Partial<Omit<SetInput, "session_uuid" | "set_number">>;

export interface TrainingPlan {
  id?: UUID; user_id: UUID; level: TrainingLevel | null; name?: string; gender: TrainingGender;
  goal: TrainingGoal; days_per_cycle: DaysPerCycle; session_minutes: SessionMinutes;
  status: PlanStatus; created_at?: string; updated_at?: string;
}
export interface Workout {
  id: UUID; plan_id: UUID; name: string; description: string | null; day_number: number;
  estimated_minutes: number; created_at?: string; updated_at?: string;
}
export interface Exercise {
  id?: UUID; name: string; description?: string | null; instructions?: string | null;
  tracking_type?: string; image_url?: string | null; video_url?: string | null;
}
export interface WorkoutExercise {
  id: UUID; workout_id: UUID; exercise_id?: UUID; exercise_order: number; sets: number;
  exercise?: Exercise;
}

export interface ExerciseHistory {
  id: UUID;
  workout_exercise_id: UUID;
  session_uuid: UUID;
  set_number: number;
  weight_kg?: HistoricalDecimal | null;
  reps?: number | null;
  duration_seconds?: number | null;
  distance_meters?: number | null;
  rpe: HistoricalDecimal;
  performed_at?: string;
  created_at?: string;
  updated_at?: string;
}

export interface SessionNote { workoutExerciseId: UUID; exerciseName?: string; comment: string; }
export interface Dose {
  distance_meters?: number; bodyweight?: boolean; method?: string; sets?: number;
  reps?: number | null; duration_seconds?: number | null; rest_seconds?: number;
  target_rpe?: number | null; notes?: string;
  interval?: { repetitions?: number; workSeconds?: number; recoverySeconds?: number; distanceMeters?: number; rpe?: number };
  suggestion?: { weight: number; reason: string; approximate: boolean };
}
export type Prescription = Record<string, Dose>;

export interface SessionProgress {
  workoutSessionId: UUID; sessionUuid: UUID; workoutId: UUID; cycleNumber: number; dayNumber: number;
  status: ExecutionStatus; version: string; canWrite: boolean; startedAt: string;
  finishedAt: string | null; discardedAt: string | null; firstPerformedAt: string | null; lastPerformedAt: string | null;
  isFinished: boolean; isCompleted: boolean; advanced: boolean; advanceReason: AdvanceReason;
  notes: SessionNote[]; registeredSetCount: number; pendingPlannedSets: number; pendingExercises: UUID[];
  completedExercises: UUID[]; totalExercises: number; progress: number; registeredSets: ExerciseHistory[];
  prescription?: Prescription;
}

export interface PlanDayProgress {
  id: UUID; name: string; dayNumber: number; totalExercises: number; progress: number; isCompleted: boolean; advanced: boolean;
}
export interface TrainingProgramProgress {
  week: number; block: number; strengthRpe: number; phase: string; deload: boolean; recentEffort: boolean;
}
export interface PlanProgress {
  planId: UUID; daysPerCycle: number; currentCycle: number; nextDay: number | null; days: PlanDayProgress[];
  lastAdvancedAt: string | null; completedDays: number; advancedDays: number; lastCompletedAt: string | null;
  progress: number; nextWorkout: PlanDayProgress | null; activeSession: SessionProgress | null;
  programComplete?: boolean; program?: TrainingProgramProgress;
}
export interface WorkoutProgress {
  prescriptionCycle?: number;
  prescription?: Prescription;
  workoutId: UUID;
  totalExercises: number;
  sessions: SessionProgress[];
  latestSession: SessionProgress | null;
  activeSession: SessionProgress | null;
}
export interface RegisterSetResult { exerciseHistory: ExerciseHistory; session: SessionProgress; }
export interface HistoryUpdateResult { exerciseHistory: ExerciseHistory; session: SessionProgress; }
export interface ReferenceSet {
  set_number: number; additional: boolean; weight_kg?: number | null; reps?: number | null;
  duration_seconds?: number | null; distance_meters?: number | null; rpe: number;
}
export interface WorkoutReference {
  setsFinishedAt: string | null; sets: ReferenceSet[]; commentFinishedAt: string | null; comment: string | null;
}
export interface SportErrorResponse { code?: PublicSportErrorCode; message: string; }

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;
export const isUUID = (value: unknown): value is UUID =>
  typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu.test(value);
const isNullableString = (value: unknown): value is string | null => value === null || typeof value === "string";
const isFiniteInteger = (value: unknown, minimum = 0): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= minimum;
const isStatus = (value: unknown): value is ExecutionStatus => value === "active" || value === "finished" || value === "discarded";
const isHistoricalDecimal = (value: unknown): value is HistoricalDecimal =>
  typeof value === "number" ? Number.isFinite(value) : typeof value === "string" && /^-?\d+(?:\.\d+)?$/u.test(value);
const publicErrorCodes = new Set<PublicSportErrorCode>([
  "INVALID_METRICS", "EXTRA_SET_LIMIT_REACHED", "INVALID_CONFIRMATION", "NOT_FOUND",
  "PROGRAM_INCOMPLETE", "ACTIVE_SESSION_EXISTS", "PLAN_NOT_ACTIVE", "DAY_MISMATCH",
  "SESSION_UUID_CONFLICT", "INVALID_PLAN", "SESSION_CLOSED", "SESSION_VERSION_CONFLICT",
  "SET_ALREADY_EXISTS", "PLANNED_SETS_INCOMPLETE", "INVALID_EXTRA_SET_NUMBER",
  "SESSION_NOT_EMPTY", "EMPTY_SESSION", "PARTIAL_CONFIRMATION_REQUIRED",
]);

export const isSportErrorResponse = (value: unknown): value is SportErrorResponse =>
  isRecord(value) && typeof value.message === "string" &&
  (value.code === undefined || (typeof value.code === "string" && publicErrorCodes.has(value.code as PublicSportErrorCode)));

export const isExerciseHistory = (value: unknown): value is ExerciseHistory => {
  if (!isRecord(value) || !isUUID(value.id) || !isUUID(value.workout_exercise_id) || !isUUID(value.session_uuid) ||
      !isFiniteInteger(value.set_number, 1) || !isHistoricalDecimal(value.rpe)) return false;
  if (value.weight_kg !== undefined && value.weight_kg !== null && !isHistoricalDecimal(value.weight_kg)) return false;
  return ["reps", "duration_seconds", "distance_meters"].every(key =>
    value[key] === undefined || value[key] === null ||
    isFiniteInteger(value[key], key === "duration_seconds" ? 1 : 0));
};

const isSessionNote = (value: unknown): value is SessionNote =>
  isRecord(value) && isUUID(value.workoutExerciseId) && typeof value.comment === "string" &&
  (value.exerciseName === undefined || typeof value.exerciseName === "string");

const isPlanDayProgress = (value: unknown): value is PlanDayProgress =>
  isRecord(value) && isUUID(value.id) && typeof value.name === "string" &&
  isFiniteInteger(value.dayNumber, 1) && isFiniteInteger(value.totalExercises) &&
  isFiniteInteger(value.progress) && value.progress <= 100 &&
  typeof value.isCompleted === "boolean" && typeof value.advanced === "boolean";

export const isSessionProgress = (value: unknown): value is SessionProgress => {
  if (!isRecord(value) || !isUUID(value.workoutSessionId) || !isUUID(value.sessionUuid) || !isUUID(value.workoutId) ||
      typeof value.cycleNumber !== "number" || typeof value.dayNumber !== "number" || !isStatus(value.status) ||
      typeof value.version !== "string" || typeof value.canWrite !== "boolean" || typeof value.startedAt !== "string" ||
      !isNullableString(value.finishedAt) || !isNullableString(value.discardedAt) || !isNullableString(value.firstPerformedAt) ||
      !isNullableString(value.lastPerformedAt) || typeof value.isFinished !== "boolean" || typeof value.isCompleted !== "boolean" ||
      typeof value.advanced !== "boolean" || (value.advanceReason !== "none" && value.advanceReason !== "finish") ||
      !Array.isArray(value.notes) || !value.notes.every(isSessionNote) || !isFiniteInteger(value.registeredSetCount) || !isFiniteInteger(value.pendingPlannedSets) ||
      !Array.isArray(value.pendingExercises) || !value.pendingExercises.every(isUUID) || !Array.isArray(value.completedExercises) ||
      !value.completedExercises.every(isUUID) || !isFiniteInteger(value.totalExercises) || !isFiniteInteger(value.progress) || value.progress > 100 ||
      !Array.isArray(value.registeredSets)) return false;
  return value.registeredSets.every(isExerciseHistory);
};

export const isPlanProgress = (value: unknown): value is PlanProgress => {
  if (!isRecord(value) || !isUUID(value.planId) || !isFiniteInteger(value.daysPerCycle, 1) ||
      !isFiniteInteger(value.currentCycle, 1) || (value.nextDay !== null && !isFiniteInteger(value.nextDay, 1)) ||
      !Array.isArray(value.days) || !value.days.every(isPlanDayProgress) ||
      !isNullableString(value.lastAdvancedAt) || !isFiniteInteger(value.completedDays) ||
      !isFiniteInteger(value.advancedDays) || !isNullableString(value.lastCompletedAt) ||
      !isFiniteInteger(value.progress) || value.progress > 100 ||
      (value.nextWorkout !== null && !isPlanDayProgress(value.nextWorkout)) ||
      (value.activeSession !== null && !isSessionProgress(value.activeSession))) return false;
  if (value.program !== undefined && (!isRecord(value.program) ||
      !isFiniteInteger(value.program.week, 1) || !isFiniteInteger(value.program.block, 1) ||
      typeof value.program.strengthRpe !== "number" || typeof value.program.phase !== "string" ||
      typeof value.program.deload !== "boolean" || typeof value.program.recentEffort !== "boolean")) return false;
  return true;
};
