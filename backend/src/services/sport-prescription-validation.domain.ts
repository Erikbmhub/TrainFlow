import type {
  MuscleContribution, Need, NeedReference, Objective, PrescriptionBlock, PrescriptionDraft, PrescriptionExercise,
  PrescriptionOccurrence, PrescriptionPolicy, RunningMeasurement, Stimulus,
} from "./sport-prescription.types.ts";
import { evaluatePrescriptionCompleteness, validCompletionPolicy } from "./sport-prescription-completeness.domain.ts";

type Issue = Readonly<{ code: string; path: string }>;
type RegionVolume = {
  directSets: number; indirectSets: number; functionalSets: number;
  exposureDays: Set<number>; directDays: Set<number>; accreditedIndirectDays: Set<number>; functionalDays: Set<number>;
};
type TracedWork = Readonly<{
  day: number;
  occurrence: PrescriptionOccurrence;
  familyId: string;
  needs: readonly NeedReference[];
  contributions: readonly MuscleContribution[];
  setIds: readonly string[];
  method: PrescriptionExercise["method"];
}>;
type DraftLedger = { setIds: Set<string>; occurrenceIds: Set<string> };
type WeekLedger = {
  volume: Map<string, RegionVolume>;
  roles: Set<Stimulus>;
  needs: Set<string>;
  occurrences: TracedWork[];
  workByMethod: Record<PrescriptionExercise["method"], number>;
};

const requiredRoles: Record<Objective, readonly Stimulus[]> = {
  strength: ["strength"],
  hypertrophy: ["volume"],
  cuerpo_griego: ["strength", "volume", "functional"],
  hybrid: ["strength", "running", "power", "explosiveness", "reactivity"],
  running: ["running"],
};

const intensityByRole: Record<Stimulus, Need["intensity"]> = {
  strength: "force", volume: "volume", functional: "quality", running: "aerobic",
  power: "quality", explosiveness: "quality", reactivity: "quality",
};

function isInteger(value: number, min: number): boolean {
  return Number.isSafeInteger(value) && value >= min;
}

function isRpe(value: number): boolean {
  return Number.isFinite(value) && value >= 1 && value <= 10;
}

function nonBlank(value: unknown): boolean {
  return typeof value === "string" && Boolean(value.trim());
}

type Resistance = Extract<PrescriptionExercise, { method: "resistance" }>;

export function validResistanceRepetitions({ min, max }: Resistance["repetitions"]): boolean {
  return isInteger(min, 1) && isInteger(max, min);
}

export function validResistanceLoad(load: Resistance["load"]): boolean {
  if (load.unit === "bodyweight") return !("value" in load || "basis" in load);
  return load.unit === "kg" && Number.isFinite(load.value) && load.value > 0
    && ["external_total", "per_implement", "machine_reading"].includes(load.basis);
}

function validRunningMeasurement(measurement: RunningMeasurement): boolean {
  return Boolean(measurement.comparisonRef.trim()) && isInteger(measurement.distanceMeters, 1)
    && isInteger(measurement.durationSeconds, 1);
}

export function areRunningMeasurementsComparable(left: RunningMeasurement, right: RunningMeasurement): boolean {
  return validRunningMeasurement(left) && validRunningMeasurement(right)
    && left.mode === right.mode && left.timeBasis === right.timeBasis && left.comparisonRef === right.comparisonRef;
}

export function validatePrescriptionPolicy(policy: PrescriptionPolicy): Issue[] {
  const issues: Issue[] = [];
  if (![1, 2].includes(policy.schemaVersion) || !policy.key.id.trim() || !policy.key.version.trim()) {
    issues.push({ code: "INVALID_POLICY_VERSION", path: "policy" });
  }
  if (!policy.provenance.sourceRef.trim()
    || (policy.provenance.approval.status === "approved" && !policy.provenance.approval.decisionRef.trim())) {
    issues.push({ code: "MISSING_POLICY_PROVENANCE", path: "policy.provenance" });
  }
  if (policy.profile.emphasis.some((region) => !region.trim())
    || new Set(policy.profile.emphasis).size !== policy.profile.emphasis.length) {
    issues.push({ code: "INVALID_EMPHASIS", path: "policy.profile" });
  }
  const needs = Object.entries(policy.needs);
  const roles = new Set(needs.map(([, need]) => need.role));
  for (const role of requiredRoles[policy.objective]) {
    if (!roles.has(role)) issues.push({ code: "MISSING_OBJECTIVE_ROLE", path: `policy.needs.${role}` });
  }
  for (const [id, need] of needs) {
    if (!id.trim() || !need.stimulusId.trim() || intensityByRole[need.role] !== need.intensity) {
      issues.push({ code: "INCOMPATIBLE_STIMULUS", path: `policy.needs.${id}` });
    }
  }
  if ((roles.has("strength") || roles.has("volume")) && !policy.levels.resistance) {
    issues.push({ code: "MISSING_DISCIPLINE_LEVEL", path: "policy.levels.resistance" });
  }
  if (roles.has("running") && !policy.levels.running) {
    issues.push({ code: "MISSING_DISCIPLINE_LEVEL", path: "policy.levels.running" });
  }
  const { running } = policy;
  if ((policy.objective === "running" && !running) || (running && (
    !roles.has("running") || !isInteger(running.targetMeters, 1) || !isInteger(running.horizonWeeks, 1)
    || (running.mode === "standalone" && roles.size !== 1)
    || (running.mode === "combined" && !roles.has("strength"))
    || (running.initialCapacity && !validRunningMeasurement(running.initialCapacity))
  ))) issues.push({ code: "INVALID_RUNNING_OBJECTIVE", path: "policy.running" });

  if (policy.frequency.recovery.status === "restricted"
    && !policy.frequency.recovery.constraintRefs.some((ref) => ref.trim())) {
    issues.push({ code: "MISSING_RECOVERY_CONSTRAINT", path: "policy.frequency.recovery" });
  }
  for (const [region, rule] of Object.entries(policy.frequency.regions)) {
    if (!region.trim() || (typeof rule === "object" && !rule.deferredReason.trim())) {
      issues.push({ code: "INVALID_FREQUENCY_RULE", path: `policy.frequency.regions.${region}` });
    }
  }
  for (const [index, rule] of (policy.indirectExposureRules ?? []).entries()) {
    if (!Object.hasOwn(policy.needs, rule.needId) || !rule.evidenceRef.trim() || !rule.familyId.trim() || !rule.region.trim()) {
      issues.push({ code: "INVALID_INDIRECT_EXPOSURE_RULE", path: `policy.indirectExposureRules.${index}` });
    }
  }
  if (policy.schemaVersion === 2 && !validCompletionPolicy(policy)) {
    issues.push({ code: "INVALID_COMPLETION_POLICY", path: "policy.completion" });
  }
  return issues;
}

function validateExercise(exercise: PrescriptionExercise, policy: PrescriptionPolicy, issues: Issue[], path: string): void {
  if (!["resistance", "technical", "running"].includes(exercise.method)) {
    issues.push({ code: "INVALID_EXERCISE_METHOD", path });
  }
  if (exercise.method === "resistance") {
    if (!validResistanceRepetitions(exercise.repetitions)) {
      issues.push({ code: "INVALID_REPETITION_RANGE", path });
    }
    if (!validResistanceLoad(exercise.load)) {
      issues.push({ code: "INCOMPATIBLE_LOAD", path });
    }
  } else if (exercise.load !== undefined || exercise.repetitions !== undefined) {
    issues.push({ code: "INCOMPATIBLE_LOAD_OR_REPETITIONS", path });
  }
  if (exercise.method === "technical" && !policy.levels[exercise.discipline]) {
    issues.push({ code: "MISSING_DISCIPLINE_LEVEL", path });
  }
  if (exercise.method === "running" && exercise.distanceMeters !== undefined
    && !isInteger(exercise.distanceMeters, 1)) issues.push({ code: "INVALID_RUNNING_DISTANCE", path });
  const { targetRpe } = exercise;
  if (targetRpe && (targetRpe.scale !== (exercise.method === "resistance" ? "rir_rpe" : "aerobic_rpe")
    || !isRpe(targetRpe.value))) issues.push({ code: "INVALID_TARGET_RPE", path });
}

function needReferences(
  exercise: PrescriptionExercise, occurrence: PrescriptionOccurrence | undefined,
  policy: PrescriptionPolicy, issues: Issue[], path: string,
) {
  const references = [
    { needId: exercise.needId, stimulusId: exercise.stimulusId },
    ...(Array.isArray(occurrence?.alsoSatisfies) ? occurrence.alsoSatisfies : []),
  ];
  const seen = new Set<string>();
  const valid: (NeedReference & { role: Stimulus })[] = [];
  for (const { needId, stimulusId } of references) {
    const need = Object.hasOwn(policy.needs, needId) ? policy.needs[needId] : undefined;
    if (seen.has(needId)) issues.push({ code: "DUPLICATE_OCCURRENCE_NEED", path });
    else if (!need || need.stimulusId !== stimulusId || !exercise.familyId.trim()
      || (need.role === "running") !== (exercise.method === "running")
      || (exercise.method === "technical" && need.intensity !== "quality")) {
      issues.push({ code: "INCOMPATIBLE_NEED_OR_METHOD", path });
    } else valid.push({ needId, stimulusId, role: need.role });
    seen.add(needId);
  }
  return valid;
}

export function isAccreditedIndirectExposure(
  familyId: string, needs: readonly NeedReference[], region: string, ref: string | undefined, policy: PrescriptionPolicy,
) {
  return Boolean(ref?.trim() && policy.indirectExposureRules?.some((rule) =>
    rule.evidenceRef === ref && needs.some(({ needId }) => rule.needId === needId)
      && rule.familyId === familyId && rule.region === region,
  ));
}

function countContribution(
  exercise: PrescriptionExercise, contribution: MuscleContribution, references: readonly NeedReference[],
  policy: PrescriptionPolicy, day: number, count: number, volume: WeekLedger["volume"], notices: Issue[], path: string,
) {
  const { region, kind, evidenceRef } = contribution;
  const entry = volume.get(region) ?? {
    directSets: 0, indirectSets: 0, functionalSets: 0,
    exposureDays: new Set<number>(), directDays: new Set<number>(),
    accreditedIndirectDays: new Set<number>(), functionalDays: new Set<number>(),
  };
  if (kind === "direct") {
    entry.directSets += count;
    entry.directDays.add(day);
    entry.exposureDays.add(day);
  } else if (kind === "functional") {
    entry.functionalSets += count;
    entry.functionalDays.add(day);
  } else {
    entry.indirectSets += count;
    if (isAccreditedIndirectExposure(exercise.familyId, references, region, evidenceRef, policy)) {
      entry.accreditedIndirectDays.add(day);
      entry.exposureDays.add(day);
    } else notices.push({ code: "INDIRECT_EXPOSURE_UNACCREDITED", path: `${path}.contributions.${region}` });
  }
  volume.set(region, entry);
}

function assessBlock(
  block: PrescriptionBlock, policy: PrescriptionPolicy, path: string, day: number,
  issues: Issue[], notices: Issue[], draft: DraftLedger, week: WeekLedger,
) {
  const exercises = block.method === "straight" ? [block.exercise] : block.components;
  const rounds = exercises[0]?.sets.length ?? 0;
  const componentTransition = block.method === "superset" ? block.betweenComponentsSeconds : 0;
  if (!rounds || exercises.some((exercise) => exercise.sets.length !== rounds)
    || (block.method === "superset" && (exercises.length < 2 || !block.compatibilityEvidenceRef.trim()))) {
    issues.push({ code: "INVALID_ROUNDS_OR_SUPERSET", path });
  }
  if (![componentTransition, block.transitionAfterSeconds, block.betweenRoundsSeconds]
    .every((seconds) => isInteger(seconds, 0))) issues.push({ code: "INVALID_BLOCK_TIME", path });

  let work = 0;
  let physicalSets = 0;
  for (const [index, exercise] of exercises.entries()) {
    const exercisePath = `${path}.components.${index}`;
    validateExercise(exercise, policy, issues, exercisePath);
    const occurrence = policy.schemaVersion === 2 ? exercise.occurrence : undefined;
    const validOccurrence = occurrence && nonBlank(occurrence.id) && nonBlank(occurrence.combinationRef)
      && nonBlank(occurrence.candidate?.identity?.id) && nonBlank(occurrence.candidate?.identity?.version)
      && nonBlank(occurrence.candidate?.configuration?.id) && nonBlank(occurrence.candidate?.configuration?.version)
      && Array.isArray(occurrence.alsoSatisfies)
      && occurrence.alsoSatisfies.every((reference) => nonBlank(reference?.needId) && nonBlank(reference?.stimulusId));
    if (policy.schemaVersion === 2) {
      if (!validOccurrence) {
        issues.push({ code: "INVALID_OCCURRENCE_REFERENCE", path: exercisePath });
      } else if (draft.occurrenceIds.has(occurrence.id)) {
        issues.push({ code: "DUPLICATE_OCCURRENCE", path: exercisePath });
      } else draft.occurrenceIds.add(occurrence.id);
    }
    const references = needReferences(exercise, validOccurrence ? occurrence : undefined, policy, issues, exercisePath);
    const countedSets: string[] = [];
    for (const [setIndex, set] of exercise.sets.entries()) {
      const setPath = `${exercisePath}.sets.${setIndex}`;
      if (!nonBlank(set.id) || draft.setIds.has(set.id)) issues.push({ code: "DUPLICATE_OR_INVALID_SET", path: setPath });
      else {
        draft.setIds.add(set.id);
        countedSets.push(set.id);
        if (isInteger(set.workSeconds, 1)) work += set.workSeconds;
      }
      if (!isInteger(set.workSeconds, 1)) issues.push({ code: "INVALID_WORK_TIME", path: setPath });
      if (set.recordedRpe !== undefined && !isRpe(set.recordedRpe)) {
        issues.push({ code: "INVALID_RECORDED_RPE", path: setPath });
      }
    }
    const countedContributions = new Set<string>();
    for (const contribution of exercise.contributions) {
      const { region, kind } = contribution;
      const key = policy.schemaVersion === 1 ? region : JSON.stringify([region, kind]);
      if (countedContributions.has(key) || !nonBlank(region)
        || (kind !== "direct" && kind !== "indirect" && (policy.schemaVersion === 1 || kind !== "functional"))
        || (policy.schemaVersion === 2 && (exercise.method === "running"
          || (exercise.method === "technical" && kind === "direct")))) {
        issues.push({ code: "DUPLICATE_OR_INVALID_CONTRIBUTION", path: exercisePath });
        continue;
      }
      countedContributions.add(key);
      if (countedSets.length) {
        countContribution(exercise, contribution, references, policy, day, countedSets.length, week.volume, notices, exercisePath);
      }
    }
    if (!countedSets.length) continue;
    week.workByMethod[exercise.method] += countedSets.length;
    if (policy.schemaVersion === 1 || exercise.method !== "running") physicalSets += countedSets.length;
    for (const { needId, role } of references) {
      week.needs.add(needId);
      week.roles.add(role);
    }
    if (validOccurrence) {
      week.occurrences.push({
        day, familyId: exercise.familyId, occurrence: {
          ...occurrence,
          candidate: { identity: { ...occurrence.candidate.identity }, configuration: { ...occurrence.candidate.configuration } },
          alsoSatisfies: occurrence.alsoSatisfies.map((reference) => ({ ...reference })),
        },
        needs: references.map(({ needId, stimulusId }) => ({ needId, stimulusId })),
        contributions: exercise.contributions.map((contribution) => ({ ...contribution })),
        setIds: countedSets,
        method: exercise.method,
      });
    }
  }
  return {
    work,
    physicalSets,
    rest: Math.max(0, rounds - 1) * block.betweenRoundsSeconds,
    transitions: rounds * Math.max(0, exercises.length - 1) * componentTransition + block.transitionAfterSeconds,
  };
}

export function validateSportPrescription(policy: PrescriptionPolicy, draft: PrescriptionDraft) {
  const issues = validatePrescriptionPolicy(policy);
  const notices: Issue[] = [];
  if (draft.schemaVersion !== policy.schemaVersion || draft.policy.id !== policy.key.id || draft.policy.version !== policy.key.version) {
    issues.push({ code: "PRESCRIPTION_POLICY_MISMATCH", path: "draft.policy" });
  }
  if (!draft.weeks.length) issues.push({ code: "MISSING_WEEKS", path: "draft.weeks" });
  if (policy.frequency.recovery.status !== "compatible") notices.push({ code: "RECOVERY_NOT_CONFIRMED", path: "policy.frequency.recovery" });

  const draftLedger: DraftLedger = { setIds: new Set(), occurrenceIds: new Set() };
  const weekIds = new Set<number>();
  const completionFacts: Parameters<typeof evaluatePrescriptionCompleteness>[1][number][] = [];
  const weeks = draft.weeks.map(({ week, sessions }, weekIndex) => {
    const path = `draft.weeks.${weekIndex}`;
    if (!isInteger(week, 1) || weekIds.has(week) || (policy.schemaVersion === 1 && !sessions.length)
      || (policy.running && week > policy.running.horizonWeeks)) issues.push({ code: "INVALID_WEEK", path });
    weekIds.add(week);
    const days = new Set<number>();
    const ledger: WeekLedger = {
      volume: new Map(), roles: new Set(), needs: new Set(), occurrences: [],
      workByMethod: { resistance: 0, technical: 0, running: 0 },
    };
    const budgets = sessions.map((session, sessionIndex) => {
      const sessionPath = `${path}.sessions.${sessionIndex}`;
      const previousIssueCount = issues.length;
      if (!isInteger(session.day, 1) || session.day > 7 || days.has(session.day) || !session.blocks.length
        || !isInteger(session.preparationSeconds, 0) || !isInteger(session.reserveSeconds, 0)
        || !isInteger(session.maxSeconds, 1)) issues.push({ code: "INVALID_SESSION", path: sessionPath });
      days.add(session.day);
      let work = 0, rest = 0, transitions = 0, physicalSets = 0;
      for (const [index, block] of session.blocks.entries()) {
        const time = assessBlock(block, policy, `${sessionPath}.blocks.${index}`, session.day, issues, notices, draftLedger, ledger);
        work += time.work;
        rest += time.rest;
        transitions += time.transitions;
        physicalSets += time.physicalSets;
      }
      const total = session.preparationSeconds + work + rest + transitions + session.reserveSeconds;
      const fits = isInteger(total, 0) && total <= session.maxSeconds;
      if (!fits) issues.push({ code: "TIME_BUDGET_EXCEEDED_OR_INVALID", path: sessionPath });
      return { day: session.day, preparation: session.preparationSeconds, work, rest, transitions,
        reserve: session.reserveSeconds, max: session.maxSeconds, total,
        fits: fits && issues.length === previousIssueCount, physicalSets };
    });

    for (const role of requiredRoles[policy.objective]) {
      if (!ledger.roles.has(role)) notices.push({ code: "UNREPRESENTED_WEEKLY_ROLE", path: `${path}.roles.${role}` });
    }
    for (const [region, rule] of Object.entries(policy.frequency.regions)) {
      const frequencyPath = `${path}.frequency.${region}`;
      if (rule === "pending") notices.push({ code: "FREQUENCY_APPLICABILITY_PENDING", path: frequencyPath });
      else if (typeof rule === "object") notices.push({ code: "FREQUENCY_DEFERRED", path: frequencyPath });
      else if (policy.schemaVersion === 1 && (ledger.volume.get(region)?.exposureDays.size ?? 0) < 2) {
        notices.push({ code: "INSUFFICIENT_WEEKLY_EXPOSURES", path: frequencyPath });
      }
    }
    completionFacts.push({ week, needs: ledger.needs, budgets, regions: ledger.volume });
    const regions = [...new Set([...Object.keys(policy.frequency.regions), ...ledger.volume.keys()])].sort();
    const sortedDays = (days?: ReadonlySet<number>) => [...days ?? []].sort((a, b) => a - b);
    return {
      week, budgets, volume: regions.map((region) => {
        const entry = ledger.volume.get(region);
        return { region, directSets: entry?.directSets ?? 0, indirectSets: entry?.indirectSets ?? 0,
          exposureDays: sortedDays(entry?.exposureDays),
          ...(policy.schemaVersion === 2 ? {
            functionalSets: entry?.functionalSets ?? 0, directDays: sortedDays(entry?.directDays),
            accreditedIndirectDays: sortedDays(entry?.accreditedIndirectDays), functionalDays: sortedDays(entry?.functionalDays),
          } : {}),
        };
      }),
      ...(policy.schemaVersion === 2 ? { occurrences: ledger.occurrences, workByMethod: ledger.workByMethod } : {}),
    };
  });

  const canEvaluate = issues.every(({ code }) => code === "TIME_BUDGET_EXCEEDED_OR_INVALID")
    && weeks.every(({ budgets }) => budgets.every(({ total }) => isInteger(total, 0)));
  return {
    structurallyValid: !issues.length,
    declaredApproval: policy.provenance.approval.status,
    operationallyAuthorized: false as const,
    persistableAsPlan: false as const,
    sportingFeasibility: "NOT_ACCREDITED" as const,
    completeness: evaluatePrescriptionCompleteness(policy, completionFacts, canEvaluate),
    issues,
    notices,
    weeks,
  };
}
