import api from "./api";
import type {
  SetMetrics,
  WorkoutSession,
} from "../types/sport.types";
import {
  contract,
  isPlanProgress,
  isWorkoutReferenceMap,
  isWorkoutSession,
} from "../types/sport.contracts";

export type { PlanProgress, SetMetrics, WorkoutReference, WorkoutSession } from "../types/sport.types";

export const startWorkout = async (id: string, session_uuid: string) =>
  contract((await api.post<unknown>(`/workouts/${id}/sessions`, { session_uuid })).data, isWorkoutSession, "WorkoutSession");

export const readWorkoutSession = async (id: string) =>
  contract((await api.get<unknown>(`/workout-sessions/${id}`)).data, isWorkoutSession, "WorkoutSession");

export async function writeNote(session: WorkoutSession, exerciseId: string, comment: string | null) {
  const url = `/workout-sessions/${session.workoutSessionId}/exercises/${exerciseId}/note`;
  const params = { expectedVersion: session.version };
  if (comment === null) {
    await api.delete(url, { params });
    return null;
  }
  return contract((await api.put<unknown>(url, { comment }, { params })).data, isWorkoutSession, "WorkoutSession");
}

export async function closeWorkout(session: WorkoutSession) {
  const discard = session.registeredSetCount === 0 && !session.notes?.length;
  const action = discard ? "discard" : "finish";
  const { data } = await api.post<unknown>(
    `/workout-sessions/${session.workoutSessionId}/${action}`,
    {
      expectedVersion: session.version,
      ...(discard ? { confirmDiscard: true } : { confirmPartial: !session.isCompleted }),
    },
  );
  if (typeof data !== "object" || data === null || !("session" in data) || !("planProgress" in data)) {
    throw new Error("Respuesta de contrato inválida: CloseWorkoutResponse.");
  }
  return {
    session: contract(data.session, isWorkoutSession, "WorkoutSession"),
    planProgress: contract(data.planProgress, isPlanProgress, "PlanProgress"),
  };
}

export async function editSet(id: string, expectedVersion: string, metrics: SetMetrics) {
  const { data } = await api.patch<unknown>(
    `/exercise-history/${id}`, metrics, { params: { expectedVersion } },
  );
  if (typeof data !== "object" || data === null || !("session" in data)) {
    throw new Error("Respuesta de contrato inválida: EditSetResponse.");
  }
  return contract(data.session, isWorkoutSession, "WorkoutSession");
}

export async function removeSet(id: string, expectedVersion: string) {
  await api.delete(`/exercise-history/${id}`, { params: { expectedVersion } });
}

export const getWorkoutReferences = async (id: string) =>
  contract((await api.get<unknown>(`/workouts/${id}/references`)).data, isWorkoutReferenceMap, "WorkoutReferenceMap");
