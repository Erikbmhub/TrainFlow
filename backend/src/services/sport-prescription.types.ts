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

export type CompletionCriterion = Readonly<{
  id: string;
  importance: "required" | "preferred";
}> & (
  | Readonly<{ kind: "need"; needId: string }>
  | Readonly<{ kind: "frequency"; region: string; channel: "muscular" | "functional"; minDays: number }>
  | Readonly<{ kind: "group_frequency"; groupId: string; regions: readonly string[]; minDays: 2; importance: "required" }>
  | Readonly<{ kind: "sessions"; count: number }>
  | Readonly<{ kind: "session_time"; maxSeconds: number }>
);

export type CompletionPolicy = Readonly<{
  version: string;
  scope: "SYNTHETIC_ONLY";
  criteria: readonly CompletionCriterion[];
}>;

export type PrescriptionPolicy = Readonly<{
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
}> & (
  | Readonly<{ schemaVersion: 1 }>
  | Readonly<{ schemaVersion: 2; completion: CompletionPolicy }>
);

export type MuscleContribution = Readonly<{
  region: string;
  kind: "direct" | "indirect" | "functional";
  evidenceRef?: string;
}>;

export type PhysicalSet = Readonly<{
  id: string;
  workSeconds: number;
  recordedRpe?: number;
}>;

export type NeedReference = Readonly<{
  needId: SelectionScope["needId"];
  stimulusId: SelectionScope["stimulusId"];
}>;

export type PrescriptionOccurrence = Readonly<{
  id: string;
  candidate: Pick<EligibilityResult, "identity" | "configuration">;
  combinationRef: string;
  alsoSatisfies: readonly NeedReference[];
}>;

export type InventoryOccurrence = Readonly<{
  id: string;
  candidate: PrescriptionOccurrence["candidate"];
  needId: string;
  additionalNeedIds?: readonly string[];
  combinationRef: string;
  contributions: readonly (MuscleContribution & { evidenceRef: string })[];
  allowedWindowIds?: readonly string[];
}>;

type ExerciseBase = NeedReference & Readonly<{
  occurrence?: PrescriptionOccurrence;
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
    distanceMeters?: number;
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

export type TracedPrescriptionExercise = PrescriptionExercise & Readonly<{
  occurrence: PrescriptionOccurrence;
}>;

export type PrescriptionBlock<Exercise extends PrescriptionExercise = PrescriptionExercise> = Readonly<{
  betweenRoundsSeconds: number;
  transitionAfterSeconds: number;
}> & (
  | Readonly<{ method: "straight"; exercise: Exercise }>
  | Readonly<{
    method: "superset";
    components: readonly [Exercise, Exercise, ...Exercise[]];
    betweenComponentsSeconds: number;
    compatibilityEvidenceRef: string;
  }>
);

type DraftBody<Exercise extends PrescriptionExercise> = Readonly<{
  policy: EligibilityResult["policy"];
  weeks: readonly Readonly<{
    week: number;
    sessions: readonly Readonly<{
      day: number;
      preparationSeconds: number;
      reserveSeconds: number;
      maxSeconds: number;
      blocks: readonly PrescriptionBlock<Exercise>[];
    }>[];
  }>[];
}>;

export type PrescriptionDraft =
  | (Readonly<{ schemaVersion: 1 }> & DraftBody<PrescriptionExercise>)
  | (Readonly<{ schemaVersion: 2 }> & DraftBody<TracedPrescriptionExercise>);
