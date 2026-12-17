import test from "node:test";
import assert from "node:assert/strict";
import { SportError } from "../src/errors/sport-error.ts";
import { sportErrorResponse } from "../src/controllers/sport-error-response.ts";
import { validateSetNumber } from "../src/services/workout-session.domain.ts";

test("El dominio usa la clase compartida y solo el adaptador asigna el estado HTTP", () => {
  assert.throws(() => validateSetNumber(2, 13, []), error => {
    assert.ok(error instanceof SportError);
    assert.equal("status" in error, false);
    assert.equal(error.code, "EXTRA_SET_LIMIT_REACHED");
    assert.equal(sportErrorResponse(error, "registerSet").status, 400);
    return true;
  });
});

// Expectativas independientes de la tabla del adaptador.
for (const [status, codes] of [
  [400, ["INVALID_METRICS", "EXTRA_SET_LIMIT_REACHED", "INVALID_CONFIRMATION"]],
  [404, ["NOT_FOUND"]],
  [409, [
    "PROGRAM_INCOMPLETE", "ACTIVE_SESSION_EXISTS", "PLAN_NOT_ACTIVE", "DAY_MISMATCH",
    "SESSION_UUID_CONFLICT", "INVALID_PLAN", "SESSION_CLOSED", "SESSION_VERSION_CONFLICT",
    "SET_ALREADY_EXISTS", "PLANNED_SETS_INCOMPLETE", "INVALID_EXTRA_SET_NUMBER",
    "SESSION_NOT_EMPTY", "EMPTY_SESSION", "PARTIAL_CONFIRMATION_REQUIRED",
  ]],
]) {
  for (const code of codes) {
    test(code + " conserva el código público e ignora estados HTTP inyectados", () => {
      const message = "Mensaje de dominio.";
      const error = Object.assign(new SportError(code, message), { status: 503 });
      assert.deepEqual(sportErrorResponse(error, "sessionAction"), { status, body: { code, message } });
    });
  }
}

for (const [operation, code, status, message] of [
  ["getPlanById", "PLAN_NOT_FOUND", 404, "Plan de entrenamiento no encontrado."],
  ["createPlan", "ACTIVE_PLAN_EXISTS", 409, "Ya existe un plan de entrenamiento activo."],
  ["updatePlanStatus", "PLAN_STATUS_CHANGE_NOT_ALLOWED", 409, "Cambio de estado no permitido."],
  ["getWorkoutById", "WORKOUT_NOT_FOUND", 404, "Entrenamiento no encontrado."],
  ["registerSet", "WORKOUT_EXERCISE_NOT_FOUND", 404, "Ejercicio programado no encontrado."],
  ["getGlobalExerciseHistory", "EXERCISE_NOT_FOUND", 404, "Ejercicio no encontrado."],
  ["changeHistory", "EXERCISE_HISTORY_NOT_FOUND", 404, "Registro del historial no encontrado."],
  ["createPlan", "TEMPLATE_INCOMPATIBLE", 422, "El catálogo de ejercicios está vacío."],
]) {
  test(code + " se mantiene interno", () => {
    assert.deepEqual(sportErrorResponse(new SportError(code, message), operation), {
      status, body: { message },
    });
  });
}

test("El conflicto de versión conserva los tres mensajes caracterizados", () => {
  const code = "SESSION_VERSION_CONFLICT";
  for (const [operation, message] of [
    ["sessionAction", "Actualiza el progreso antes de confirmar."],
    ["sessionAction", "Actualiza la ejecución antes de continuar."],
    ["changeHistory", "El entrenamiento ha cambiado. Revisa la serie."],
  ]) {
    const error = Object.assign(new SportError(code, message), { sql: "privado", cause: new Error("interno") });
    assert.deepEqual(sportErrorResponse(error, operation), { status: 409, body: { code, message } });
  }
});

for (const [operation, message] of [
  ["createPlan", "Error al crear el plan de entrenamiento."],
  ["getPlans", "Error al recuperar los planes de entrenamiento."],
  ["getActivePlan", "Error al recuperar el plan activo."],
  ["getPlanById", "Error al recuperar el plan de entrenamiento."],
  ["updatePlanStatus", "Error al actualizar el estado del plan."],
  ["getPlanProgress", "Error al recuperar el progreso del plan."],
  ["deletePlan", "Error al eliminar el plan de entrenamiento."],
  ["getWorkoutById", "Error al recuperar el entrenamiento."],
  ["getWorkoutExerciseById", "Error al recuperar el ejercicio programado."],
  ["registerSet", "Error al registrar la serie."],
  ["getExerciseHistory", "Error al recuperar el historial del ejercicio."],
  ["getGlobalExerciseHistory", "Error al recuperar el historial global del ejercicio."],
  ["getWorkoutProgress", "Error al recuperar el progreso del entrenamiento."],
  ["changeHistory", "Error al modificar el registro del historial."],
  ["sessionAction", "Error al gestionar la ejecución deportiva."],
]) {
  test(operation + " devuelve su 500 sin exponer el error inesperado", () => {
    for (const error of [
      null, undefined, "privado", new Error("Plan de entrenamiento no encontrado."),
      { code: "NOT_FOUND", status: 404, message: "privado", sql: "SELECT ...", stack: "interno" },
      new SportError("DESCONOCIDO", "privado"),
      new SportError("__proto__", "privado"),
      new SportError("constructor", "privado"),
      Object.assign(new SportError("NOT_FOUND", "privado"), { message: { sql: "privado" } }),
    ]) {
      assert.deepEqual(sportErrorResponse(error, operation), { status: 500, body: { message } });
    }
  });
}

test("Una operación JavaScript desconocida usa un 500 genérico", () => {
  assert.deepEqual(sportErrorResponse(new Error("privado"), "toString"), {
    status: 500, body: { message: "Error interno del servidor." },
  });
});
