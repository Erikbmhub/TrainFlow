import type { Level, Objective, Stimulus } from "./sport-prescription.types.ts";

type Range = readonly [min: number, max: number];
type Phase = "entry" | "habitual";
type Method = "force" | "volume" | "high_reps" | "functional" | "power";
export type QuantitativeBand = Readonly<{
  sets: Range;
  reps?: Range;
  relativePercent?: Range;
  targetRpe?: Range;
  workSeconds?: Range;
  pauseSeconds: Range;
}>;
type Band = QuantitativeBand;

function resistance(sets: Range, reps: Range, relativePercent: Range, targetRpe: Range, pauseSeconds: Range): Band {
  return { sets, reps, relativePercent, targetRpe, pauseSeconds };
}

const force: Record<Level, Record<Phase, Band>> = {
  beginner: {
    entry: resistance([1, 2], [6, 10], [55, 70], [6, 7], [120, 180]),
    habitual: resistance([2, 3], [6, 10], [60, 75], [6, 7], [120, 180]),
  },
  intermediate: {
    entry: resistance([2, 2], [5, 8], [65, 75], [6, 7], [150, 240]),
    habitual: resistance([2, 3], [4, 8], [70, 85], [7, 8], [150, 240]),
  },
  expert: {
    entry: resistance([2, 2], [5, 8], [65, 75], [6, 7], [180, 300]),
    habitual: resistance([2, 4], [3, 6], [75, 88], [7, 8], [180, 300]),
  },
};

const volume: Record<Level, Record<Phase, Band>> = {
  beginner: {
    entry: resistance([1, 2], [8, 12], [50, 65], [6, 7], [90, 150]),
    habitual: resistance([2, 3], [8, 15], [55, 70], [6, 7], [90, 150]),
  },
  intermediate: {
    entry: resistance([2, 2], [8, 12], [55, 70], [6, 7], [90, 180]),
    habitual: resistance([2, 4], [8, 15], [55, 75], [7, 8], [90, 180]),
  },
  expert: {
    entry: resistance([2, 2], [8, 12], [55, 70], [6, 7], [90, 180]),
    habitual: resistance([2, 4], [6, 15], [60, 80], [7, 8], [90, 180]),
  },
};

const highRepsEntry: Band = { sets: [1, 2], reps: [12, 15], targetRpe: [6, 7], pauseSeconds: [90, 150] };
const highRepsHabitual: Band = { sets: [2, 3], reps: [15, 20], targetRpe: [7, 8], pauseSeconds: [90, 150] };
const functional: Record<Phase, Band> = {
  entry: { sets: [1, 2], workSeconds: [20, 40], pauseSeconds: [60, 120] },
  habitual: { sets: [2, 3], workSeconds: [20, 40], pauseSeconds: [60, 120] },
};
const power: Record<Phase, Band> = {
  entry: { sets: [1, 2], reps: [2, 3], relativePercent: [30, 70], pauseSeconds: [120, 240] },
  habitual: { sets: [2, 3], reps: [2, 4], relativePercent: [30, 70], pauseSeconds: [120, 240] },
};

type QuantitativeRow = Readonly<{
  method: Method;
  role: Stimulus;
  levels: Partial<Record<Level, Partial<Record<Phase, Band>>>>;
  objectives: readonly Objective[];
  sourceRefs: readonly ("acsm" | "loads" | "rests")[];
  condition: string;
}>;

export const quantitativeHypotheses = {
  version: "c3.8.3-synthetic-v1",
  status: "NUMERICAL_HYPOTHESIS",
  sources: {
    acsm: "https://pubmed.ncbi.nlm.nih.gov/41843416/",
    loads: "https://pubmed.ncbi.nlm.nih.gov/25853914/",
    rests: "https://pubmed.ncbi.nlm.nih.gov/26605807/",
    supersets: "https://pubmed.ncbi.nlm.nih.gov/39072654/",
    progression: "https://pubmed.ncbi.nlm.nih.gov/36199287/",
  },
  rows: [
    { method: "force", role: "strength", levels: force, objectives: ["strength", "hypertrophy", "cuerpo_griego", "hybrid"],
      sourceRefs: ["acsm", "rests"], condition: "Comparable configuration; no maximal test or load inferred from level." },
    { method: "volume", role: "volume", levels: volume, objectives: ["strength", "hypertrophy", "cuerpo_griego", "hybrid"],
      sourceRefs: ["acsm", "loads"], condition: "Submaximal quality; dose and recovery assessed together." },
    { method: "high_reps", role: "volume", objectives: ["strength", "hypertrophy", "cuerpo_griego", "hybrid"],
      levels: { beginner: { entry: highRepsEntry }, intermediate: { entry: highRepsEntry, habitual: highRepsHabitual },
        expert: { entry: highRepsEntry, habitual: highRepsHabitual } },
      sourceRefs: ["loads"], condition: "Appropriate for the exact task, context and level; not restricted to accessories." },
    { method: "functional", role: "functional", objectives: ["strength", "hypertrophy", "cuerpo_griego", "hybrid"],
      levels: { beginner: functional, intermediate: functional, expert: functional },
      sourceRefs: ["acsm"], condition: "Stable low-demand control; seconds are a fixture hypothesis, not a fatigue target." },
    { method: "power", role: "power", objectives: ["hybrid"], levels: { beginner: power, intermediate: power, expert: power },
      sourceRefs: ["acsm"], condition: "Only if accredited, without impact here; stop on loss of speed or control." },
  ] satisfies readonly QuantitativeRow[] as readonly QuantitativeRow[],
  superset: { rounds: [2, 3] as Range, reps: [8, 20] as Range, pauseSeconds: [90, 150] as Range,
    targetRpe: [6, 8] as Range, sourceRefs: ["supersets"] },
  weeklyDirectSets: {
    strength: { entry: [2, 4], beginner: [4, 6], intermediate: [4, 8], expert: [4, 10] },
    hypertrophy: { entry: [4, 6], beginner: [4, 8], intermediate: [6, 10], expert: [8, 12] },
    cuerpo_griego: { entry: [4, 6], beginner: [4, 6], intermediate: [4, 8], expert: [4, 8],
      intermediateEmphasis: [6, 10], expertEmphasis: [8, 12] },
  },
  review: { separationHoursHeuristic: [48, 72], comparableExposuresForReview: 2, automaticProgression: false,
    sourceRefs: ["progression"] },
} as const;

export type QuantitativeMethod = Method;
export type QuantitativePhase = Phase;

export function resolveQuantitativeBands(objective: Objective, level: Level, phase: Phase, role: Stimulus) {
  return quantitativeHypotheses.rows.flatMap((row) => {
    const band = row.levels[level]?.[phase];
    return band && row.role === role && row.objectives.includes(objective)
      ? [{ method: row.method, band, condition: row.condition, sourceRefs: row.sourceRefs }]
      : [];
  });
}
