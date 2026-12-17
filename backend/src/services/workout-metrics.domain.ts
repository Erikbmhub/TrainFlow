import { SportError } from "../errors/sport-error.ts";
import type { SetInput } from "../types/sport.types.ts";

const trackingFields: Record<string, readonly (keyof SetInput)[]> = {
  weight_reps: ["weight_kg", "reps"],
  reps: ["reps"],
  time: ["duration_seconds"],
  distance: ["distance_meters"],
  distance_time: ["distance_meters", "duration_seconds"],
  weight_distance: ["weight_kg", "distance_meters"],
  weight_time: ["weight_kg", "duration_seconds"],
  weight_distance_time: ["weight_kg", "distance_meters", "duration_seconds"],
};

const availableFields: readonly (keyof SetInput)[] = [
  "weight_kg", "reps", "duration_seconds", "distance_meters",
];

export function allowedMetricFields(trackingType: string | undefined): readonly (keyof SetInput)[] {
  return trackingType ? trackingFields[trackingType] ?? [] : [];
}

export function validateMetrics(trackingType: string | undefined, data: SetInput): void {
  const requiredFields = trackingType ? trackingFields[trackingType] : undefined;
  if (!requiredFields) {
    throw new SportError("INVALID_METRICS", "Tipo de registro no válido.");
  }
  for (const field of requiredFields) {
    if (data[field] === undefined || data[field] === null) {
      throw new SportError("INVALID_METRICS", `El campo ${field} es obligatorio.`);
    }
  }
  for (const field of availableFields) {
    if (!requiredFields.includes(field) && data[field] !== undefined && data[field] !== null) {
      throw new SportError(
        "INVALID_METRICS",
        `El campo ${field} no es compatible con este ejercicio.`,
      );
    }
  }
}
