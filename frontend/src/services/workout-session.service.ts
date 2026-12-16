import api from "./api";

export interface WorkoutSession {
  workoutSessionId: string;
  cycleNumber: number;
  advanced?: boolean;
  sessionUuid: string;
  workoutId: string;
  status: "active" | "finished" | "discarded";
  version: string;
  canWrite: boolean;
  notes: Array<{ workoutExerciseId: string; exerciseName?: string; comment: string }>;
  registeredSetCount: number;
  registeredSets: Array<SetMetrics & { id: string; workout_exercise_id: string; set_number: number }>;
  pendingExercises: string[];
  completedExercises: string[];
  progress: number;
  isCompleted: boolean;
}

export const startWorkout = async (id: string, session_uuid: string) =>
  (await api.post<WorkoutSession>(`/workouts/${id}/sessions`, { session_uuid })).data;

export const readWorkoutSession = async (id: string) =>
  (await api.get<WorkoutSession>(`/workout-sessions/${id}`)).data;

export interface PlanProgress {
  planId: string;
  currentCycle: number;
  nextDay: number | null;
  programComplete?: boolean;
  daysPerCycle: number;
  advancedDays: number;
  activeSession: WorkoutSession | null;
  days: Array<{ id: string; advanced: boolean; progress: number; isCompleted: boolean }>;
  progress: number;
}

export async function writeNote(session: WorkoutSession, exerciseId: string, comment: string | null) {
  const url = `/workout-sessions/${session.workoutSessionId}/exercises/${exerciseId}/note`;
  const params = { expectedVersion: session.version };
  if (comment === null) {
    await api.delete(url, { params });
    return null;
  }
  return (await api.put<WorkoutSession>(url, { comment }, { params })).data;
}

export async function closeWorkout(session: WorkoutSession) {
  const discard = session.registeredSetCount === 0 && !session.notes?.length;
  const action = discard ? "discard" : "finish";
  const { data } = await api.post<{ session: WorkoutSession; planProgress: PlanProgress }>(
    `/workout-sessions/${session.workoutSessionId}/${action}`,
    {
      expectedVersion: session.version,
      ...(discard ? { confirmDiscard: true } : { confirmPartial: !session.isCompleted }),
    },
  );
  return data;
}

export type SetMetrics = Partial<Record<
  "weight_kg" | "reps" | "duration_seconds" | "distance_meters" | "rpe", number
>>;

export async function editSet(id: string, expectedVersion: string, metrics: SetMetrics) {
  const { data } = await api.patch<{ session: WorkoutSession }>(
    `/exercise-history/${id}`, metrics, { params: { expectedVersion } },
  );
  return data.session;
}

export async function removeSet(id: string, expectedVersion: string) {
  await api.delete(`/exercise-history/${id}`, { params: { expectedVersion } });
}

export interface WorkoutReference {
  setsFinishedAt: string | null;
  sets: Array<Record<keyof SetMetrics, number | null> & { set_number: number; additional: boolean; rpe: number }>;
  commentFinishedAt: string | null;
  comment: string | null;
}

export const getWorkoutReferences = async (id: string) =>
  (await api.get<Record<string, WorkoutReference>>(`/workouts/${id}/references`)).data;
