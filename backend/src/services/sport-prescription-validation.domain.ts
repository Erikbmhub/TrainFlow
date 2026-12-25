import type {
  Need, Objective, PrescriptionBlock, PrescriptionDraft, PrescriptionExercise, PrescriptionPolicy, RunningMeasurement, Stimulus,
} from "./sport-prescription.types.ts";

type Issue = Readonly<{ code: string; path: string }>;
type RegionVolume = { directSets: number; indirectSets: number; exposureDays: Set<number> };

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
  if (policy.schemaVersion !== 1 || !policy.key.id.trim() || !policy.key.version.trim()) {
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
  return issues;
}

function validateExercise(exercise: PrescriptionExercise, policy: PrescriptionPolicy, issues: Issue[], path: string): void {
  const need = Object.hasOwn(policy.needs, exercise.needId) ? policy.needs[exercise.needId] : undefined;
  if (!need || need.stimulusId !== exercise.stimulusId || !exercise.familyId.trim()
    || (need.role === "running") !== (exercise.method === "running")
    || (exercise.method === "technical" && need.intensity !== "quality")) {
    issues.push({ code: "INCOMPATIBLE_NEED_OR_METHOD", path });
  }
  if (exercise.method === "resistance") {
    const { repetitions, load } = exercise;
    if (!isInteger(repetitions.min, 1) || !isInteger(repetitions.max, repetitions.min)) {
      issues.push({ code: "INVALID_REPETITION_RANGE", path });
    }
    if ((load.unit !== "kg" && load.unit !== "bodyweight")
      || (load.unit === "kg" && (!Number.isFinite(load.value) || load.value <= 0
        || !["external_total", "per_implement", "machine_reading"].includes(load.basis)))
      || (load.unit === "bodyweight" && ("value" in load || "basis" in load))) {
      issues.push({ code: "INCOMPATIBLE_LOAD", path });
    }
  } else if (exercise.load !== undefined || exercise.repetitions !== undefined) {
    issues.push({ code: "INCOMPATIBLE_LOAD_OR_REPETITIONS", path });
  }
  if (exercise.method === "technical" && !policy.levels[exercise.discipline]) {
    issues.push({ code: "MISSING_DISCIPLINE_LEVEL", path });
  }
  const { targetRpe } = exercise;
  if (targetRpe && (targetRpe.scale !== (exercise.method === "resistance" ? "rir_rpe" : "aerobic_rpe")
    || !isRpe(targetRpe.value))) issues.push({ code: "INVALID_TARGET_RPE", path });
  const regions = exercise.contributions.map(({ region }) => region);
  if (regions.some((region) => !region.trim()) || new Set(regions).size !== regions.length) {
    issues.push({ code: "DUPLICATE_OR_INVALID_CONTRIBUTION", path });
  }
}

function eligibleIndirect(exercise: PrescriptionExercise, region: string, ref: string | undefined, policy: PrescriptionPolicy) {
  return Boolean(ref?.trim() && policy.indirectExposureRules?.some((rule) =>
    rule.evidenceRef === ref && rule.needId === exercise.needId && rule.familyId === exercise.familyId && rule.region === region,
  ));
}

function assessBlock(
  block: PrescriptionBlock, policy: PrescriptionPolicy, path: string, day: number,
  issues: Issue[], notices: Issue[], setIds: Set<string>, volume: Map<string, RegionVolume>, roles: Set<Stimulus>,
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
    let distinctSets = 0;
    for (const [setIndex, set] of exercise.sets.entries()) {
      const setPath = `${exercisePath}.sets.${setIndex}`;
      if (!set.id.trim() || setIds.has(set.id)) issues.push({ code: "DUPLICATE_OR_INVALID_SET", path: setPath });
      else {
        setIds.add(set.id);
        distinctSets++;
        if (isInteger(set.workSeconds, 1)) work += set.workSeconds;
      }
      if (!isInteger(set.workSeconds, 1)) issues.push({ code: "INVALID_WORK_TIME", path: setPath });
      if (set.recordedRpe !== undefined && !isRpe(set.recordedRpe)) {
        issues.push({ code: "INVALID_RECORDED_RPE", path: setPath });
      }
    }
    physicalSets += distinctSets;
    if (distinctSets && Object.hasOwn(policy.needs, exercise.needId)
      && policy.needs[exercise.needId].stimulusId === exercise.stimulusId) roles.add(policy.needs[exercise.needId].role);
    const countedRegions = new Set<string>();
    for (const { region, kind, evidenceRef } of exercise.contributions) {
      if (!distinctSets || countedRegions.has(region)) continue;
      countedRegions.add(region);
      const entry = volume.get(region) ?? { directSets: 0, indirectSets: 0, exposureDays: new Set<number>() };
      if (kind === "direct") {
        entry.directSets += distinctSets;
        entry.exposureDays.add(day);
      } else {
        entry.indirectSets += distinctSets;
        if (eligibleIndirect(exercise, region, evidenceRef, policy)) entry.exposureDays.add(day);
        else notices.push({ code: "INDIRECT_EXPOSURE_UNACCREDITED", path: `${exercisePath}.contributions.${region}` });
      }
      volume.set(region, entry);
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
  if (draft.schemaVersion !== 1 || draft.policy.id !== policy.key.id || draft.policy.version !== policy.key.version) {
    issues.push({ code: "PRESCRIPTION_POLICY_MISMATCH", path: "draft.policy" });
  }
  if (!draft.weeks.length) issues.push({ code: "MISSING_WEEKS", path: "draft.weeks" });
  if (policy.frequency.recovery.status !== "compatible") notices.push({ code: "RECOVERY_NOT_CONFIRMED", path: "policy.frequency.recovery" });

  const setIds = new Set<string>();
  const weekIds = new Set<number>();
  const weeks = draft.weeks.map(({ week, sessions }, weekIndex) => {
    const path = `draft.weeks.${weekIndex}`;
    if (!isInteger(week, 1) || weekIds.has(week) || !sessions.length
      || (policy.running && week > policy.running.horizonWeeks)) issues.push({ code: "INVALID_WEEK", path });
    weekIds.add(week);
    const days = new Set<number>();
    const volume = new Map<string, RegionVolume>();
    const roles = new Set<Stimulus>();
    const budgets = sessions.map((session, sessionIndex) => {
      const sessionPath = `${path}.sessions.${sessionIndex}`;
      const previousIssueCount = issues.length;
      if (!isInteger(session.day, 1) || session.day > 7 || days.has(session.day) || !session.blocks.length
        || !isInteger(session.preparationSeconds, 0) || !isInteger(session.reserveSeconds, 0)
        || !isInteger(session.maxSeconds, 1)) issues.push({ code: "INVALID_SESSION", path: sessionPath });
      days.add(session.day);
      let work = 0, rest = 0, transitions = 0, physicalSets = 0;
      for (const [index, block] of session.blocks.entries()) {
        const time = assessBlock(block, policy, `${sessionPath}.blocks.${index}`, session.day, issues, notices, setIds, volume, roles);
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
      if (!roles.has(role)) notices.push({ code: "UNREPRESENTED_WEEKLY_ROLE", path: `${path}.roles.${role}` });
    }
    for (const [region, rule] of Object.entries(policy.frequency.regions)) {
      const frequencyPath = `${path}.frequency.${region}`;
      if (rule === "pending") notices.push({ code: "FREQUENCY_APPLICABILITY_PENDING", path: frequencyPath });
      else if (typeof rule === "object") notices.push({ code: "FREQUENCY_DEFERRED", path: frequencyPath });
      else if ((volume.get(region)?.exposureDays.size ?? 0) < 2) {
        notices.push({ code: "INSUFFICIENT_WEEKLY_EXPOSURES", path: frequencyPath });
      }
    }
    const regions = [...new Set([...Object.keys(policy.frequency.regions), ...volume.keys()])].sort();
    return {
      week, budgets, volume: regions.map((region) => {
        const entry = volume.get(region);
        return { region, directSets: entry?.directSets ?? 0, indirectSets: entry?.indirectSets ?? 0,
          exposureDays: [...entry?.exposureDays ?? []].sort((a, b) => a - b) };
      }),
    };
  });

  return {
    structurallyValid: !issues.length,
    declaredApproval: policy.provenance.approval.status,
    operationallyAuthorized: false as const,
    sportingFeasibility: "NOT_ACCREDITED" as const,
    issues,
    notices,
    weeks,
  };
}
