import { UniqueConstraintError } from "sequelize";
import { SportError } from "../errors/sport-error.ts";

export function planNotFound(): SportError {
  return new SportError("PLAN_NOT_FOUND", "Plan de entrenamiento no encontrado.");
}

export function activePlanExists(): SportError {
  return new SportError("ACTIVE_PLAN_EXISTS", "Ya existe un plan de entrenamiento activo.");
}

// Se ejecuta tras el rechazo de la transacción administrada por Sequelize.
export function rethrowPlanConflict(error: unknown): never {
  if (error instanceof UniqueConstraintError && error.parent &&
      "constraint" in error.parent &&
      error.parent.constraint === "training_plans_user_active_idx") {
    throw activePlanExists();
  }
  throw error;
}
