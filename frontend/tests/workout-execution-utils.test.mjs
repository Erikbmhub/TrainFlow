import test from "node:test";
import assert from "node:assert/strict";
import {
  needsWorkoutRead,
  workoutErrorMessage,
} from "../src/components/Main/Workout/useWorkoutExecution.utils.ts";

const axiosError = (status, data) => Object.assign(new Error("request"), {
  isAxiosError: true,
  response: { status, data },
});

test("needsWorkoutRead conserva la política de reconciliación por estado", () => {
  assert.equal(needsWorkoutRead(new Error("network")), true);
  assert.equal(needsWorkoutRead(axiosError(500, {})), true);
  assert.equal(needsWorkoutRead(axiosError(408, {})), true);
  assert.equal(needsWorkoutRead(axiosError(409, { code: "SESSION_IDENTITY_CHANGED" })), false);
  assert.equal(needsWorkoutRead(axiosError(409, { code: "SESSION_VERSION_CONFLICT" })), true);
  assert.equal(needsWorkoutRead(axiosError(400, {})), false);
});

test("workoutErrorMessage conserva mensajes públicos y fallback", () => {
  assert.equal(workoutErrorMessage(axiosError(400, { message: "Dato inválido" })), "Dato inválido");
  assert.equal(workoutErrorMessage(axiosError(500, {})), "No se pudo confirmar la operación.");
  assert.equal(workoutErrorMessage(new Error("interno")), "No se pudo confirmar la operación.");
});
