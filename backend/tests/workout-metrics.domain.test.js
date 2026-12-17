import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

import { SportError } from "../src/errors/sport-error.ts";
import { validateMetrics } from "../src/services/workout-metrics.domain.ts";

const base = { session_uuid: randomUUID(), set_number: 1, rpe: 7 };

test("validateMetrics acepta los campos exactos de cada tracking type", () => {
  validateMetrics("weight_reps", { ...base, weight_kg: 50, reps: 8 });
  validateMetrics("reps", { ...base, reps: 8 });
  validateMetrics("time", { ...base, duration_seconds: 30 });
  validateMetrics("distance", { ...base, distance_meters: 400 });
  validateMetrics("distance_time", { ...base, distance_meters: 400, duration_seconds: 90 });
  validateMetrics("weight_distance", { ...base, weight_kg: 50, distance_meters: 400 });
  validateMetrics("weight_time", { ...base, weight_kg: 50, duration_seconds: 90 });
  validateMetrics("weight_distance_time", { ...base, weight_kg: 50, distance_meters: 400, duration_seconds: 90 });
});

test("validateMetrics conserva códigos y mensajes de incompatibilidad", () => {
  assert.throws(() => validateMetrics("unknown", base), new SportError("INVALID_METRICS", "Tipo de registro no válido."));
  assert.throws(() => validateMetrics("reps", base), new SportError("INVALID_METRICS", "El campo reps es obligatorio."));
  assert.throws(() => validateMetrics("reps", { ...base, reps: 8, weight_kg: 50 }),
    new SportError("INVALID_METRICS", "El campo weight_kg no es compatible con este ejercicio."));
});

test("validateMetrics trata null como ausencia, igual que la implementación previa", () => {
  assert.throws(() => validateMetrics("weight_reps", { ...base, weight_kg: null, reps: 8 }),
    new SportError("INVALID_METRICS", "El campo weight_kg es obligatorio."));
  validateMetrics("reps", { ...base, reps: 8, weight_kg: null });
});
