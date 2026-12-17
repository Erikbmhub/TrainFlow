export type UUID = string;
export type ExecutionStatus = "active" | "finished" | "discarded";
export type AdvanceReason = "none" | "finish";
export type HistoricalDecimal = number | string;
export type MetricName = "weight_kg" | "reps" | "duration_seconds" | "distance_meters" | "rpe";
export type SetMetrics = Partial<Record<MetricName, number>>;
export type TrainingLevel = "beginner" | "intermediate" | "expert";
export type TrainingGender = "male" | "female";
export type TrainingGoal = "strength" | "hybrid";
export type PlanStatus = "active" | "paused" | "completed" | "abandoned";
export type DaysPerCycle = 3 | 4 | 5 | 6;
export type SessionMinutes = 60 | 90;

export interface CreatePlanInput {
  level?: TrainingLevel; gender: TrainingGender; goal: TrainingGoal;
  days_per_cycle: DaysPerCycle; session_minutes: SessionMinutes;
}
export interface UpdatePlanStatusInput { status: PlanStatus; }
export interface StartSessionInput { session_uuid: UUID; }
export interface CloseSessionInput { expectedVersion: string; confirmPartial?: boolean; confirmDiscard?: boolean; }
export interface NoteInput { comment: string; }
export interface SetInput {
  session_uuid: UUID; set_number: number; weight_kg?: number | null; reps?: number | null;
  duration_seconds?: number | null; distance_meters?: number | null; rpe: number;
}
export type HistoryPatchInput = Partial<Omit<SetInput, "session_uuid" | "set_number">>;

export interface ExerciseHistory {
  id: UUID; workout_exercise_id: UUID; session_uuid: UUID; set_number: number;
  weight_kg?: HistoricalDecimal | null; reps?: number | null; duration_seconds?: number | null;
  distance_meters?: number | null; rpe: HistoricalDecimal; performed_at?: string; created_at?: string; updated_at?: string;
}
export interface SessionNote { workoutExerciseId: UUID; exerciseName?: string; comment: string; }
export interface Dose {
  distance_meters?: number; bodyweight?: boolean; method?: string; sets?: number; reps?: number | null;
  duration_seconds?: number | null; rest_seconds?: number; target_rpe?: number | null; notes?: string;
  interval?: { repetitions?: number; workSeconds?: number; recoverySeconds?: number; distanceMeters?: number; rpe?: number };
  suggestion?: { weight: number; reason: string; approximate: boolean };
}
export type Prescription = Record<string, Dose>;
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
  id: UUID; workout_id: UUID; exercise_id?: UUID; exercise_order: number; sets: number; exercise?: Exercise;
}
export type WorkoutExerciseDetail = WorkoutExercise & { exercise: Exercise };
export type WorkoutWithExercises = Workout & { workoutExercises: WorkoutExerciseDetail[] };
export type PlanDetail = TrainingPlan & { id: UUID; workouts: WorkoutWithExercises[] };
export type WorkoutDetail = WorkoutWithExercises & { plan: TrainingPlan };
export type AssignedExerciseDetail = WorkoutExerciseDetail & {
  workout: Workout & { plan: TrainingPlan };
  registeredSets: ExerciseHistory[];
  completedExercises: UUID[];
  totalExercises: number;
  progress: number;
  isCompleted: boolean;
  startedAt: string;
  lastPerformedAt: string | null;
};
export interface WorkoutSession {
  workoutSessionId: UUID; sessionUuid: UUID; workoutId: UUID; cycleNumber: number; dayNumber: number;
  status: ExecutionStatus; version: string; canWrite: boolean; startedAt: string; finishedAt: string | null;
  discardedAt: string | null; firstPerformedAt: string | null; lastPerformedAt: string | null;
  isFinished: boolean; isCompleted: boolean; advanced: boolean; advanceReason: AdvanceReason;
  notes: SessionNote[]; registeredSetCount: number; pendingPlannedSets: number; pendingExercises: UUID[];
  completedExercises: UUID[]; totalExercises: number; progress: number; registeredSets: ExerciseHistory[];
  prescription?: Prescription;
}
export interface PlanDayProgress {
  id: UUID; name: string; dayNumber: number; totalExercises: number; progress: number; isCompleted: boolean; advanced: boolean;
}
export interface PlanProgress {
  planId: UUID; daysPerCycle: number; currentCycle: number; nextDay: number | null; days: PlanDayProgress[];
  lastAdvancedAt: string | null; completedDays: number; advancedDays: number; lastCompletedAt: string | null;
  progress: number; nextWorkout: PlanDayProgress | null; activeSession: WorkoutSession | null; programComplete?: boolean;
  program?: { week: number; block: number; strengthRpe: number; phase: string; deload: boolean; recentEffort: boolean };
}
export interface WorkoutProgress {
  prescriptionCycle?: number;
  prescription?: Prescription;
  workoutId: UUID;
  totalExercises: number;
  latestSession: WorkoutSession | null;
  activeSession: WorkoutSession | null;
  sessions: WorkoutSession[];
}
export interface PlanResponse { message: string; plan: TrainingPlan; }
export interface RegisterSetResponse {
  message: string;
  session: WorkoutSession;
  exerciseHistory: ExerciseHistory;
}
export interface HistoryUpdateResponse {
  message: string;
  exerciseHistory: ExerciseHistory;
  session: WorkoutSession;
}
export interface WorkoutReference {
  setsFinishedAt: string | null;
  sets: Array<{ set_number: number; additional: boolean; weight_kg?: number | null; reps?: number | null; duration_seconds?: number | null; distance_meters?: number | null; rpe: number }>;
  commentFinishedAt: string | null; comment: string | null;
}
