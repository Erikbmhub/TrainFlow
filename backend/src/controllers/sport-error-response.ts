import type { Response } from "express";
import { SportError, type SportErrorCode } from "../errors/sport-error.ts";

type Contract = { status: 400 | 404 | 409 | 422; includeCode: boolean };

const contracts = {
  INVALID_METRICS: { status: 400, includeCode: true },
  EXTRA_SET_LIMIT_REACHED: { status: 400, includeCode: true },
  INVALID_CONFIRMATION: { status: 400, includeCode: true },
  NOT_FOUND: { status: 404, includeCode: true },
  PROGRAM_INCOMPLETE: { status: 409, includeCode: true },
  ACTIVE_SESSION_EXISTS: { status: 409, includeCode: true },
  PLAN_NOT_ACTIVE: { status: 409, includeCode: true },
  DAY_MISMATCH: { status: 409, includeCode: true },
  SESSION_UUID_CONFLICT: { status: 409, includeCode: true },
  INVALID_PLAN: { status: 409, includeCode: true },
  SESSION_CLOSED: { status: 409, includeCode: true },
  SESSION_VERSION_CONFLICT: { status: 409, includeCode: true },
  SET_ALREADY_EXISTS: { status: 409, includeCode: true },
  PLANNED_SETS_INCOMPLETE: { status: 409, includeCode: true },
  INVALID_EXTRA_SET_NUMBER: { status: 409, includeCode: true },
  SESSION_NOT_EMPTY: { status: 409, includeCode: true },
  EMPTY_SESSION: { status: 409, includeCode: true },
  PARTIAL_CONFIRMATION_REQUIRED: { status: 409, includeCode: true },
  PLAN_NOT_FOUND: { status: 404, includeCode: false },
  ACTIVE_PLAN_EXISTS: { status: 409, includeCode: false },
  PLAN_STATUS_CHANGE_NOT_ALLOWED: { status: 409, includeCode: false },
  WORKOUT_NOT_FOUND: { status: 404, includeCode: false },
  WORKOUT_EXERCISE_NOT_FOUND: { status: 404, includeCode: false },
  EXERCISE_NOT_FOUND: { status: 404, includeCode: false },
  EXERCISE_HISTORY_NOT_FOUND: { status: 404, includeCode: false },
  TEMPLATE_INCOMPATIBLE: { status: 422, includeCode: false },
} satisfies Record<SportErrorCode, Contract>;

const unexpectedMessages = {
  createPlan: "Error al crear el plan de entrenamiento.",
  getPlans: "Error al recuperar los planes de entrenamiento.",
  getActivePlan: "Error al recuperar el plan activo.",
  getPlanById: "Error al recuperar el plan de entrenamiento.",
  updatePlanStatus: "Error al actualizar el estado del plan.",
  getPlanProgress: "Error al recuperar el progreso del plan.",
  deletePlan: "Error al eliminar el plan de entrenamiento.",
  getWorkoutById: "Error al recuperar el entrenamiento.",
  getWorkoutExerciseById: "Error al recuperar el ejercicio programado.",
  registerSet: "Error al registrar la serie.",
  getExerciseHistory: "Error al recuperar el historial del ejercicio.",
  getGlobalExerciseHistory: "Error al recuperar el historial global del ejercicio.",
  getWorkoutProgress: "Error al recuperar el progreso del entrenamiento.",
  changeHistory: "Error al modificar el registro del historial.",
  sessionAction: "Error al gestionar la ejecución deportiva.",
};

type SportErrorResponse = {
  status: Contract["status"] | 500;
  body: { message: string; code?: SportErrorCode };
};

type Operation = keyof typeof unexpectedMessages;

// Transformación pura, independiente de Express.
export function sportErrorResponse(
  error: unknown,
  operation: Operation,
): SportErrorResponse {
  // Los consumidores JavaScript pueden proporcionar códigos ajenos a la unión.
  if (error instanceof SportError && typeof error.code === "string" &&
      Object.hasOwn(contracts, error.code) && typeof error.message === "string") {
    const { code, message } = error;
    const { status, includeCode } = contracts[code];
    return { status, body: includeCode ? { code, message } : { message } };
  }

  const message = Object.hasOwn(unexpectedMessages, operation)
    ? unexpectedMessages[operation]
    : "Error interno del servidor.";
  return { status: 500, body: { message } };
}

const unexpectedLogs: Record<Operation, string | null> = {
  createPlan: "Error inesperado al crear el plan.",
  getPlans: "Error inesperado al recuperar los planes.",
  getActivePlan: "Error inesperado al recuperar el plan activo.",
  getPlanById: "Error inesperado al recuperar el plan.",
  updatePlanStatus: "Error inesperado al actualizar el estado del plan.",
  getPlanProgress: "Error inesperado al recuperar el progreso del plan.",
  deletePlan: "Error inesperado al eliminar el plan de entrenamiento.",
  getWorkoutById: "Error inesperado al recuperar el entrenamiento.",
  getWorkoutExerciseById: "Error inesperado al recuperar el ejercicio programado.",
  registerSet: "Error inesperado al registrar la serie.",
  getExerciseHistory: "Error inesperado al recuperar el historial del ejercicio.",
  getGlobalExerciseHistory: "Error inesperado al recuperar el historial global del ejercicio.",
  getWorkoutProgress: "Error inesperado al recuperar el progreso del entrenamiento.",
  changeHistory: "Error inesperado al modificar el registro deportivo.",
  // Las operaciones de sesiones y comentarios conservan su política sin registro de excepciones.
  sessionAction: null,
};

export function sendSportError(res: Response, error: unknown, operation: Operation) {
  const { status, body } = sportErrorResponse(error, operation);
  const log = unexpectedLogs[operation];
  if (status === 500 && typeof log === "string") console.error(log);
  return res.status(status).json(body);
}
