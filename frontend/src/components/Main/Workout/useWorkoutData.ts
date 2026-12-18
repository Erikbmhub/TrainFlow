import { useEffect, useState } from "react";
import { isAxiosError } from "axios";
import { getWorkoutById, getWorkoutProgress } from "../../../services/workout.service";
import { getWorkoutReferences } from "../../../services/workout-session.service";
import type { PlanProgress, Prescription, WorkoutDetail, WorkoutSession } from "../../../types/sport.types";

export type LoadedWorkout = WorkoutDetail & { prescription?: Prescription; prescriptionCycle?: number };
type WorkoutReferences = Awaited<ReturnType<typeof getWorkoutReferences>>;
type AcceptSession = (session: WorkoutSession, progress?: PlanProgress) => void;

function errorMessage(error: unknown) {
  if (isAxiosError(error) && typeof error.response?.data === "object" && error.response.data !== null &&
      "message" in error.response.data && typeof error.response.data.message === "string") {
    return error.response.data.message;
  }
  return "No se ha podido recuperar el entrenamiento.";
}

export function useWorkoutData(id: string, accept: AcceptSession) {
  const [attempt, setAttempt] = useState(0);
  const [workout, setWorkout] = useState<LoadedWorkout | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [references, setReferences] = useState<WorkoutReferences | null>(null);
  const [referenceError, setReferenceError] = useState(false);
  const [referenceAttempt, setReferenceAttempt] = useState(0);

  useEffect(() => {
    let ignore = false;
    queueMicrotask(async () => {
      if (ignore) return;
      try {
        const data = await getWorkoutReferences(id);
        if (!ignore) setReferences(data);
      } catch {
        if (!ignore) setReferenceError(true);
      }
    });
    return () => { ignore = true; };
  }, [id, referenceAttempt]);

  useEffect(() => {
    let ignore = false;
    const loadWorkout = async () => {
      try {
        const [workoutData, progressData] = await Promise.all([
          getWorkoutById(id),
          getWorkoutProgress(id),
        ]);
        if (!ignore) {
          setWorkout({ ...workoutData, prescription: progressData.prescription, prescriptionCycle: progressData.prescriptionCycle });
          if (progressData.activeSession) accept(progressData.activeSession);
          setError(null);
        }
      } catch (reason) {
        if (!ignore) {
          setWorkout(null);
          setError(errorMessage(reason));
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    };
    queueMicrotask(() => { if (!ignore) void loadWorkout(); });
    return () => { ignore = true; };
  }, [id, attempt, accept]);

  return {
    workout,
    loading,
    error,
    retryWorkout: () => { setError(null); setLoading(true); setAttempt(previous => previous + 1); },
    references,
    referenceError,
    retryReferences: () => { setReferenceError(false); setReferenceAttempt(previous => previous + 1); },
  };
}
