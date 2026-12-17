import type { MetricName, SetMetrics } from "../../../../../types/sport.types";

export type TrackingType =
  | "weight_reps"
  | "reps"
  | "time"
  | "distance"
  | "distance_time"
  | "weight_distance"
  | "weight_time"
  | "weight_distance_time";

export type MetricField = Exclude<MetricName, "rpe">;

export interface FieldConfig {
  label: string;
  min: number;
  max: number;
  step: number;
}

export const MAX_EXTRA_SETS = 10;

export const trackingFields: Readonly<Record<TrackingType, readonly MetricField[]>> = {
  weight_reps: ["weight_kg", "reps"],
  reps: ["reps"],
  time: ["duration_seconds"],
  distance: ["distance_meters"],
  distance_time: ["distance_meters", "duration_seconds"],
  weight_distance: ["weight_kg", "distance_meters"],
  weight_time: ["weight_kg", "duration_seconds"],
  weight_distance_time: ["weight_kg", "distance_meters", "duration_seconds"],
};

export const fieldConfig: Readonly<Record<MetricName, FieldConfig>> = {
  weight_kg: { label: "Peso (kg)", min: 0, max: 9999.99, step: 0.05 },
  reps: { label: "Repeticiones", min: 0, max: 2147483647, step: 1 },
  duration_seconds: { label: "Duración (s)", min: 1, max: 2147483647, step: 1 },
  distance_meters: { label: "Distancia (m)", min: 0, max: 2147483647, step: 1 },
  rpe: { label: "RPE real", min: 1, max: 10, step: 0.5 },
};

export const editConfig: Readonly<Record<MetricName, FieldConfig>> = {
  ...fieldConfig,
  weight_kg: { ...fieldConfig.weight_kg, step: 0.01 },
  rpe: { ...fieldConfig.rpe, step: 0.1 },
};

export function getTrackingFields(trackingType: string): readonly MetricField[] | undefined {
  return trackingFields[trackingType as TrackingType];
}

export function readMetrics(
  fields: readonly MetricName[],
  values: Readonly<Record<MetricName, string>>,
  config: Readonly<Record<MetricName, FieldConfig>> = fieldConfig,
): SetMetrics {
  return Object.fromEntries(fields.map((field) => {
    const value = Number(values[field]);
    const { min, max, label } = config[field];
    if (!values[field].trim() || !Number.isFinite(value) || value < min || value > max) {
      throw new Error(`El campo ${label} no es válido.`);
    }
    return [field, value];
  })) as SetMetrics;
}
