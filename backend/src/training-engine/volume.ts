import type { Dose, Level } from "./period.ts";
import type { Row } from "./selection.ts";

export const limits = {
  beginner: { working:12, jumps:0, hardIntervals:0, approaches:1 },
  intermediate: { working:18, jumps:12, hardIntervals:6, approaches:2 },
  expert: { working:20, jumps:12, hardIntervals:8, approaches:3 },
};

export function secondsFor(d: Dose, unilateral: boolean) {
  // La pausa de intervalo y rest_seconds representan la misma recuperación.
  const work = d.duration_seconds ?? (unilateral ? 70 : 40);
  return 60 + d.sets * work + (d.sets - 1) * d.rest_seconds;
}

type Entry = { row: Row; dose: Dose };
export function volume(entries: Entry[]) {
  const muscles: Record<string,number> = {};
  const patterns: Record<string,number> = {};
  const methods: Record<string,number> = {};
  const intensity: Record<string,number> = {};
  let main = 0, accessory = 0, jumps = 0, hardIntervals = 0;
  for (const {row, dose} of entries) {
    const { method, sets, target_rpe } = dose;
    methods[method] = (methods[method] ?? 0) + sets;
    const rpe = target_rpe ?? "technical";
    intensity[rpe] = (intensity[rpe] ?? 0) + sets;
    if (row.movement_type === "jump") jumps += sets * (dose.reps ?? 3);
    if (method === "hiit") hardIntervals += sets;
    if (method !== "strength" && method !== "hypertrophy") continue;
    if (method === "strength") main += sets;
    else accessory += sets;
    for (const [map,key] of [[muscles,row.primary_muscle],[patterns,row.movement_type]] as const)
      map[key] = (map[key] ?? 0) + sets;
  }
  return { muscles, patterns, methods, intensity, main, accessory, jumps, hardIntervals };
}

export function withinLimits(v: ReturnType<typeof volume>, level: Level) {
  const cap = limits[level];
  return v.main + v.accessory <= cap.working && v.jumps <= cap.jumps && v.hardIntervals <= cap.hardIntervals;
}
