import type { EligibilityResult } from "./exercise-eligibility.domain.ts";
import type { SelectionScope } from "./exercise-selection-freshness.domain.ts";

export type Objective = "strength" | "hypertrophy" | "cuerpo_griego" | "hybrid" | "running";
export type Discipline = "resistance" | "running" | "plyometrics";
export type Level = "beginner" | "intermediate" | "expert";
export type Stimulus = "strength" | "volume" | "functional" | "running" | "power" | "explosiveness" | "reactivity";
export type Need = Readonly<{
  stimulusId: SelectionScope["stimulusId"];
  role: Stimulus;
  intensity: "force" | "volume" | "quality" | "aerobic";
}>;

export type RunningObjective = Readonly<{
  mode: "standalone" | "combined";
  targetMeters: number;
  horizonWeeks: number;
  initialCapacity?: RunningMeasurement;
}>;

export type RunningMeasurement = Readonly<{
  mode: "outdoor" | "treadmill";
  timeBasis: "active" | "elapsed";
  comparisonRef: string;
  distanceMeters: number;
  durationSeconds: number;
}>;

export type PrescriptionPolicy = Readonly<{
  schemaVersion: 1;
  key: EligibilityResult["policy"];
  objective: Objective;
  profile: Readonly<{
    kind: "male" | "female" | "custom";
    emphasis: readonly string[];
  }>;
  levels: Readonly<Partial<Record<Discipline, Level>>>;
  needs: Readonly<Record<SelectionScope["needId"], Need>>;
  // Only an explicitly accredited indirect contribution can qualify as an exposure.
  indirectExposureRules?: readonly Readonly<{ needId: string; familyId: string; region: string; evidenceRef: string }>[];
  frequency: Readonly<{
    regions: Readonly<Record<string, "applicable" | "pending" | { deferredReason: string }>>;
    recovery: Readonly<{ status: "unassessed" | "compatible" | "restricted"; constraintRefs: readonly string[] }>;
  }>;
  provenance: Readonly<{
    sourceRef: string;
    approval: { status: "draft" | "revoked" } | { status: "approved"; decisionRef: string };
  }>;
  running?: RunningObjective;
}>;

export type MuscleContribution = Readonly<{
  region: string;
  kind: "direct" | "indirect";
  evidenceRef?: string;
}>;

type PhysicalSet = Readonly<{
  id: string;
  workSeconds: number;
  recordedRpe?: number;
}>;

type ExerciseBase = Readonly<{
  needId: SelectionScope["needId"];
  stimulusId: SelectionScope["stimulusId"];
  familyId: string;
  contributions: readonly MuscleContribution[];
  sets: readonly PhysicalSet[];
}>;

export type PrescriptionExercise = ExerciseBase & (
  | Readonly<{
    method: "resistance";
    repetitions: Readonly<{ min: number; max: number }>;
    load: Readonly<{ unit: "kg"; value: number; basis: "external_total" | "per_implement" | "machine_reading" }>
      | Readonly<{ unit: "bodyweight" }>;
    targetRpe?: Readonly<{ scale: "rir_rpe"; value: number }>;
  }>
  | Readonly<{
    method: "running";
    repetitions?: never;
    load?: never;
    targetRpe?: Readonly<{ scale: "aerobic_rpe"; value: number }>;
  }>
  | Readonly<{
    method: "technical";
    discipline: "resistance" | "plyometrics";
    repetitions?: never;
    load?: never;
    targetRpe?: never;
  }>
);

export type PrescriptionBlock = Readonly<{
  betweenRoundsSeconds: number;
  transitionAfterSeconds: number;
}> & (
  | Readonly<{ method: "straight"; exercise: PrescriptionExercise }>
  | Readonly<{
    method: "superset";
    components: readonly [PrescriptionExercise, PrescriptionExercise, ...PrescriptionExercise[]];
    betweenComponentsSeconds: number;
    compatibilityEvidenceRef: string;
  }>
);

export type PrescriptionDraft = Readonly<{
  schemaVersion: 1;
  policy: EligibilityResult["policy"];
  weeks: readonly Readonly<{
    week: number;
    sessions: readonly Readonly<{
      day: number;
      preparationSeconds: number;
      reserveSeconds: number;
      maxSeconds: number;
      blocks: readonly PrescriptionBlock[];
    }>[];
  }>[];
}>;
