export type SportErrorCode =
  | "INVALID_METRICS"
  | "EXTRA_SET_LIMIT_REACHED"
  | "INVALID_CONFIRMATION"
  | "NOT_FOUND"
  | "PROGRAM_INCOMPLETE"
  | "ACTIVE_SESSION_EXISTS"
  | "PLAN_NOT_ACTIVE"
  | "DAY_MISMATCH"
  | "SESSION_UUID_CONFLICT"
  | "INVALID_PLAN"
  | "SESSION_CLOSED"
  | "SESSION_VERSION_CONFLICT"
  | "SET_ALREADY_EXISTS"
  | "PLANNED_SETS_INCOMPLETE"
  | "INVALID_EXTRA_SET_NUMBER"
  | "SESSION_NOT_EMPTY"
  | "EMPTY_SESSION"
  | "PARTIAL_CONFIRMATION_REQUIRED"
  // Códigos internos para contratos históricos que solo devuelven message.
  | "PLAN_NOT_FOUND"
  | "ACTIVE_PLAN_EXISTS"
  | "PLAN_STATUS_CHANGE_NOT_ALLOWED"
  | "WORKOUT_NOT_FOUND"
  | "WORKOUT_EXERCISE_NOT_FOUND"
  | "EXERCISE_NOT_FOUND"
  | "EXERCISE_HISTORY_NOT_FOUND"
  | "TEMPLATE_INCOMPATIBLE";

// El mensaje es público. Nunca incluir detalles de persistencia ni datos privados.
export class SportError extends Error {
  readonly code: SportErrorCode;

  constructor(code: SportErrorCode, message: string) {
    super(message);
    this.code = code;
  }
}
