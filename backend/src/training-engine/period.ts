export type Level = "beginner" | "intermediate" | "expert";
export type Method = "strength" | "hypertrophy" | "power" | "plyometrics" | "agility" |
  "aerobic" | "hiit" | "sprint_intervals" | "circuit" | "stability" | "mobility" | "recovery";
export type Interval = {
  repetitions: number; workSeconds: number; recoverySeconds: number;
  distanceMeters?: number; rpe: number;
};
export function phase(week: number, level: Level) {
  if (!Number.isInteger(week) || week < 1 || week > 12) throw new RangeError("Ciclo fuera del programa");
  const block = Math.ceil(week / 4);
  const deload = week % 4 === 0;
  const base = [6,7,8,5,7,7,8,5,7,8,8,5][week-1];
  const strengthRpe = level === "beginner" ? Math.min(7, Math.max(5, base-1))
    : level === "expert" && !deload ? Math.min(8, base+1) : base;
  return { week, block, deload, strengthRpe,
    phase: deload ? "Descarga" : ["Base", "Desarrollo", "Consolidación"][block-1] };
}

export type Dose = {
  method: Method; sets: number; reps: number | null; duration_seconds: number | null;
  rest_seconds: number; target_rpe: number | null; notes: string;
  interval?: Interval;
  distance_meters?: number;
  bodyweight?: boolean;
};
export function prescribe(base: Dose, level: Level, week: number): Dose {
  const { deload, strengthRpe } = phase(week, level);
  const dose = { ...base };
  if (base.method === "strength") dose.target_rpe = strengthRpe;
  if (base.method === "hypertrophy") dose.target_rpe = Math.min(7, strengthRpe);
  if (!deload) return dose;
  dose.sets = Math.max(1, Math.round(base.sets * 0.6));
  if (base.distance_meters) dose.distance_meters = Math.ceil(base.distance_meters * 0.7);
  if (base.duration_seconds) dose.duration_seconds = Math.ceil(base.duration_seconds * 0.7);
  if (base.reps && base.method !== "strength" && base.method !== "hypertrophy")
    dose.reps = Math.ceil(base.reps * 0.65);
  if (base.interval) {
    dose.method = "aerobic";
    dose.target_rpe = 3;
    dose.interval = { ...base.interval, repetitions: dose.sets, workSeconds: dose.duration_seconds!, rpe: 3 };
    dose.notes = "Alterna carrera suave y caminata. Sin aceleraciones.";
  } else if (base.method === "aerobic") dose.target_rpe = 3;
  return dose;
}
