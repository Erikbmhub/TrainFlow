import { isAxiosError } from "axios";
import api from "./api";
import { contract } from "../types/sport.contracts";

export type SportPreviewSelection = {
  objective: "strength" | "hypertrophy" | "cuerpo_griego";
  level: "beginner" | "intermediate" | "expert";
  profile: { kind: "neutral" | "male" | "female" | "custom"; emphasis?: string[] };
  minutes: 60 | 90;
  sessions: 3 | 4 | 5 | 6;
};

type PreviewLoad = { unit: "bodyweight" } |
  { unit: "kg"; value: number; basis: "external_total" | "per_implement" | "machine_reading" };

export type PreviewExercise = {
  name: string;
  sets: number;
  workSecondsPerSet: number[];
  restSeconds: number;
} & ({ method: "technical" } | {
  method: "resistance";
  repetitions: { min: number; max: number };
  targetRpe: { scale: "rir_rpe"; value: number };
  load: PreviewLoad;
});

export type PreviewJourney = {
  id: string;
  durationSeconds: number;
  exercises: PreviewExercise[];
};

const feasibilityFailures = ["SCENARIO_UNAVAILABLE", "PROVEN_INFEASIBLE", "INSUFFICIENT_CONTEXT", "SEARCH_INCONCLUSIVE"] as const;
const optimalities = ["PROVEN_OPTIMAL", "SEARCH_LIMITED", "CONTEXT_LIMITED", "NOT_EVALUATED"] as const;

export type SportPreviewResult =
  | { status: "FEASIBLE"; journeys: PreviewJourney[]; optimality: typeof optimalities[number] }
  | { status: typeof feasibilityFailures[number] };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const isWhole = (value: unknown, min: number): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= min;

function isLoad(value: unknown): value is PreviewLoad {
  return isRecord(value) && (value.unit === "bodyweight" ||
    (value.unit === "kg" && typeof value.value === "number" && Number.isFinite(value.value) && value.value > 0 &&
      (value.basis === "external_total" || value.basis === "per_implement" || value.basis === "machine_reading")));
}

function isExercise(value: unknown): value is PreviewExercise {
  if (!isRecord(value) || typeof value.name !== "string" || !value.name.trim() ||
    !isWhole(value.sets, 1) || !isWhole(value.restSeconds, 0) || !Array.isArray(value.workSecondsPerSet) ||
    value.workSecondsPerSet.length !== value.sets || !value.workSecondsPerSet.every((seconds) => isWhole(seconds, 1))) return false;

  if (value.method === "technical") return true;
  const { repetitions, targetRpe, load } = value;
  return value.method === "resistance" && isRecord(repetitions) && isWhole(repetitions.min, 1) &&
    isWhole(repetitions.max, repetitions.min) && isLoad(load) && isRecord(targetRpe) &&
    targetRpe.scale === "rir_rpe" && typeof targetRpe.value === "number" && targetRpe.value >= 1 && targetRpe.value <= 10;
}

function matchesPreview(value: unknown, selection: SportPreviewSelection): value is SportPreviewResult {
  if (!isRecord(value) || value.operationallyAuthorized !== false || value.persistableAsPlan !== false) return false;
  if (value.status !== "FEASIBLE") {
    return value.journeys === undefined && feasibilityFailures.some((status) => value.status === status);
  }
  return optimalities.some((status) => value.optimality === status) &&
    Array.isArray(value.journeys) && value.journeys.length === selection.sessions &&
    value.journeys.every((journey, index) => isRecord(journey) && journey.id === `A${index + 1}` &&
      isWhole(journey.durationSeconds, 1) && journey.durationSeconds <= selection.minutes * 60 &&
      Array.isArray(journey.exercises) && journey.exercises.length > 0 && journey.exercises.every(isExercise));
}

export async function fetchSportPreview(selection: SportPreviewSelection, signal: AbortSignal): Promise<SportPreviewResult> {
  const response = await api.post<unknown>("/sport/v2/preview", selection, { signal });
  return contract(response.data, (value): value is SportPreviewResult => matchesPreview(value, selection), "SportPreviewResult");
}

export function sportPreviewError(error: unknown): string {
  if (!isAxiosError(error)) return "No se pudo leer la respuesta de previsualización.";

  switch (error.response?.status) {
    case 400: return "La selección no es válida. Revisa los parámetros.";
    case 401: return "La sesión ya no es válida. Vuelve a iniciar sesión.";
    case 403: return "La previsualización no está autorizada para esta sesión u origen.";
    case 404: return "La previsualización V2 no está habilitada en el servidor local.";
    case 429: return "Hay demasiadas solicitudes o un cálculo en curso. Espera antes de volver a intentarlo.";
    case 503: return "Se agotó el tiempo de cálculo. Puedes volver a intentarlo.";
    default: return "No se pudo obtener la previsualización. Inténtalo de nuevo.";
  }
}
