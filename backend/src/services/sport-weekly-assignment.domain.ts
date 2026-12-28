import { selectionCandidateKey } from "./exercise-selection.domain.ts";
import { prepareSportCandidates, type CandidatePreparationContext } from "./sport-candidate-preparation.domain.ts";
import { searchComposition } from "./sport-composition-search.domain.ts";
import type { ExperimentalDose } from "./sport-experimental-dose.domain.ts";
import { compositionExercise, draftFor, straightCompositionBlock, type CompositionSession } from "./sport-microcycle-composition.domain.ts";
import type { DocumentaryConfigurationRegistry } from "./sport-objective-policy-review.domain.ts";
import type { ResolvedSportPolicy } from "./sport-policy-resolution.domain.ts";
import type { CompletionCriterion, MuscleContribution } from "./sport-prescription.types.ts";
import { validatePrescriptionPolicy, validateSportPrescription } from "./sport-prescription-validation.domain.ts";
import { checkSyntheticRecovery, validSyntheticRecovery, type ReservedWindow, type SyntheticRecovery } from "./sport-weekly-recovery.domain.ts";

type Candidate = Parameters<typeof selectionCandidateKey>[0];
type Window = Omit<CompositionSession, "blocks"> & ReservedWindow & Readonly<{ id: string }>;
type InventoryOccurrence = Readonly<{
  id: string;
  candidate: Candidate;
  needId: string;
  additionalNeedIds?: readonly string[];
  combinationRef: string;
  contributions: readonly (MuscleContribution & { evidenceRef: string })[];
  allowedWindowIds?: readonly string[];
}>;

export type SyntheticWeeklyAssignmentInput = Readonly<{
  policy: ResolvedSportPolicy;
  registry: DocumentaryConfigurationRegistry;
  context: CandidatePreparationContext;
  inventory: Readonly<{
    scope: "SYNTHETIC_ONLY";
    snapshotRef: string;
    version: string;
    sourceRef: string;
    occurrences: readonly InventoryOccurrence[];
  }>;
  availability: Readonly<{ status: "UNKNOWN" }>
    | Readonly<{ status: "CONFIRMED"; windows: readonly Window[] }>;
  recovery: SyntheticRecovery | null;
  maxAttempts: number;
}>;

const boundary = { operationallyAuthorized: false, persistableAsPlan: false } as const;
const groupFrequencyVersion = "c2-synthetic-groups-v1";
const groups = {
  chest: ["chest"], lats: ["lats"], upperBack: ["upper-back"],
  shoulders: ["anterior-deltoid", "lateral-deltoid", "posterior-deltoid"],
  elbowFlexors: ["biceps"], elbowExtensors: ["triceps"], quadriceps: ["quadriceps"],
  hamstrings: ["hamstrings"], glutes: ["glutes"], calves: ["calves"],
} as const;

const byKey = (a: string, b: string) => a < b ? -1 : Number(a > b);

// Las únicas puntuaciones admitidas aquí son las suministradas por una
// prueba sintética. C.3 decide cómo derivarlas del contexto deportivo.
export type SyntheticAssignmentScore = Readonly<{
  priorities: readonly [adequacy: number, interference: number, complementarity: number,
    emphasis: number, continuity: number, logistics: number];
  key: string;
}>;

export function compareSyntheticAssignmentScores(a: SyntheticAssignmentScore, b: SyntheticAssignmentScore): number {
  for (const [index, priority] of a.priorities.entries()) {
    if (priority !== b.priorities[index]) return priority - b.priorities[index];
  }
  return byKey(a.key, b.key);
}

function doseKey(offer: ExperimentalDose): string {
  const { dose } = offer;
  const effort = dose.method === "technical" ? [dose.method, dose.discipline]
    : [dose.method, dose.repetitions.min, dose.repetitions.max, dose.targetRpe?.scale, dose.targetRpe?.value,
      dose.load.unit, dose.load.unit === "kg" ? dose.load.value : null, dose.load.unit === "kg" ? dose.load.basis : null];
  return JSON.stringify([effort, offer.relativePercent, offer.sets, offer.workSeconds, offer.pauseSeconds, offer.transitionSeconds]);
}

function overlap(a: Window, b: Window): boolean {
  if (a.startsAtSeconds === undefined || b.startsAtSeconds === undefined) return false;
  return a.startsAtSeconds < b.startsAtSeconds + b.maxSeconds
    && b.startsAtSeconds < a.startsAtSeconds + a.maxSeconds;
}

type Finding = Readonly<{ code: string; ref?: string; actual?: number; expected?: number }>;

export function composeSyntheticWeeklyAssignment(input: SyntheticWeeklyAssignmentInput) {
  const { context, inventory, availability, recovery } = input;
  const basePolicy = input.policy.prescription;
  const suppliedCriteria = Array.isArray(basePolicy.completion?.criteria) ? basePolicy.completion.criteria : [];
  const sessionCriterion = suppliedCriteria.find((item) => item?.kind === "sessions" && item.importance === "required");
  const timeCriterion = suppliedCriteria.find((item) => item?.kind === "session_time" && item.importance === "required");
  const occurrenceIds = new Set(inventory.occurrences.map(({ id }) => id));
  const findings = new Map<string, Finding>();
  const note = (finding: Finding) => {
    const key = JSON.stringify([finding.code, finding.ref]);
    const previous = findings.get(key);
    if (!previous || (finding.actual !== undefined && finding.actual > (previous.actual ?? -1))) findings.set(key, finding);
  };
  let attempts = 0;
  const result = () => ({
    ...boundary, attempts, diagnostics: [...findings.entries()].sort(([a], [b]) => byKey(a, b)).map(([, item]) => item),
  });
  const reject = <Status extends "INVALID_INPUT" | "PROVEN_INFEASIBLE" | "INSUFFICIENT_CONTEXT" | "SEARCH_INCONCLUSIVE">(
    status: Status, finding?: Finding,
  ) => {
    if (finding) note(finding);
    return { ...result(), status };
  };

  if (input.policy.status !== "POLICY_RESOLVED" || basePolicy.schemaVersion !== 2
    || basePolicy.provenance.approval.status !== "draft" || basePolicy.running !== undefined
    || !["strength", "hypertrophy", "cuerpo_griego"].includes(basePolicy.objective)
    || !Number.isSafeInteger(input.maxAttempts) || input.maxAttempts < 0
    || inventory.scope !== "SYNTHETIC_ONLY" || inventory.snapshotRef !== context.validity.snapshot.snapshotRef
    || !inventory.version.trim() || !inventory.sourceRef.trim()
    || occurrenceIds.size !== inventory.occurrences.length || validatePrescriptionPolicy(basePolicy).length
    || sessionCriterion?.kind !== "sessions" || ![3, 4, 5, 6].includes(sessionCriterion.count)
    || timeCriterion?.kind !== "session_time" || ![3600, 5400].includes(timeCriterion.maxSeconds)
    || (recovery !== null && !validSyntheticRecovery(recovery, occurrenceIds))) {
    return reject("INVALID_INPUT", { code: "INVALID_WEEKLY_ASSIGNMENT" });
  }
  const requiredSessions = sessionCriterion.count;
  const maxSessionSeconds = timeCriterion.maxSeconds;
  if (inventory.occurrences.some(({ id, needId, additionalNeedIds, combinationRef, contributions }) =>
    !id.trim() || !combinationRef.trim() || !Object.hasOwn(basePolicy.needs, needId)
      || (additionalNeedIds ?? []).some((id) => !Object.hasOwn(basePolicy.needs, id))
      || new Set([needId, ...additionalNeedIds ?? []]).size !== 1 + (additionalNeedIds?.length ?? 0)
      || contributions.some(({ evidenceRef }) => !evidenceRef.trim()))) {
    return reject("INVALID_INPUT", { code: "INVALID_INVENTORY_OCCURRENCE" });
  }
  if (availability.status === "CONFIRMED" && (
    new Set(availability.windows.map(({ id }) => id)).size !== availability.windows.length
    || availability.windows.some(({ id, day, preparationSeconds, reserveSeconds, maxSeconds, startsAtSeconds }) =>
      !id.trim() || !Number.isSafeInteger(day) || day < 1 || day > 7
      || !Number.isSafeInteger(maxSeconds) || maxSeconds < 1
      || !Number.isSafeInteger(preparationSeconds) || preparationSeconds < 0
      || !Number.isSafeInteger(reserveSeconds) || reserveSeconds < 0
      || (startsAtSeconds !== undefined && (!Number.isSafeInteger(startsAtSeconds)
        || !Number.isSafeInteger(startsAtSeconds + maxSeconds)))))) {
    return reject("INVALID_INPUT", { code: "INVALID_AVAILABILITY_WINDOWS" });
  }
  if (inventory.occurrences.length < requiredSessions) {
    return reject("PROVEN_INFEASIBLE", {
      code: "INSUFFICIENT_OCCURRENCES_FOR_SESSIONS", actual: inventory.occurrences.length, expected: requiredSessions,
    });
  }
  if (availability.status === "UNKNOWN") return reject("INSUFFICIENT_CONTEXT", { code: "AVAILABILITY_UNKNOWN" });
  const windows = availability.windows.map((window) => ({ ...window, maxSeconds: Math.min(window.maxSeconds, maxSessionSeconds) }))
    .sort((a, b) => a.day - b.day || byKey(a.id, b.id));
  const days = new Set(windows.map(({ day }) => day));
  if (days.size < requiredSessions) {
    return reject("PROVEN_INFEASIBLE", { code: "INSUFFICIENT_AVAILABLE_DAYS", actual: days.size, expected: requiredSessions });
  }
  const windowIds = new Set(windows.map(({ id }) => id));
  if (inventory.occurrences.some(({ allowedWindowIds }) => allowedWindowIds?.some((id) => !windowIds.has(id)))) {
    return reject("INVALID_INPUT", { code: "UNKNOWN_INVENTORY_WINDOW" });
  }

  const prepared = prepareSportCandidates(input.policy, input.registry, context);
  if (prepared.status === "CANDIDATES_NOT_PREPARED") {
    if ("planning" in prepared && prepared.planning?.status === "STALE_SNAPSHOT") {
      return reject("INSUFFICIENT_CONTEXT", { code: "STALE_CANDIDATE_CONTEXT" });
    }
    return reject("INVALID_INPUT", { code: prepared.diagnostics[0]?.code ?? "INCOHERENT_CANDIDATE_CONTEXT" });
  }
  const criteria: CompletionCriterion[] = Object.entries(groups).map(([groupId, regions]) => ({
    id: `group:${groupId}`, groupId, regions, kind: "group_frequency", minDays: 2, importance: "required",
  }));
  const policy = {
    ...basePolicy,
    completion: { ...basePolicy.completion, version: groupFrequencyVersion, criteria: [...basePolicy.completion.criteria, ...criteria] },
  };
  const options = new Map(prepared.options.map((option) => [selectionCandidateKey(option.candidate), option]));
  const excluded = new Set([
    ...context.facts.excludedIdentityIds,
    ...input.registry.blocked.filter(({ reason }) => reason === "PREVENTIVE_EXCLUSION").map(({ identityId }) => identityId),
  ]);
  const sortedInventory = [...inventory.occurrences].sort((a, b) => byKey(a.id, b.id));
  const vetoed = sortedInventory.find(({ candidate }) => excluded.has(candidate.identity.id));
  if (vetoed) return reject("PROVEN_INFEASIBLE", { code: "FIXED_OCCURRENCE_EXCLUDED", ref: vetoed.id });
  const items: { id: string; block: ReturnType<typeof straightCompositionBlock>; allowed: Window[] }[] = [];
  const offerTrace = [];
  for (const item of sortedInventory) {
    const candidateKey = selectionCandidateKey(item.candidate);
    const option = options.get(candidateKey);
    const needIds = [item.needId, ...[...item.additionalNeedIds ?? []].sort(byKey)];
    const offers = needIds.map((needId) => option?.relations.find((relation) => relation.needId === needId)
      ?.offers.find(({ combinationRef }) => combinationRef === item.combinationRef));
    const [offer] = offers;
    if (!option?.familyId || !offer || offers.some((entry) => !entry)) {
      for (const finding of prepared.diagnostics) {
        if (finding.candidateKey === candidateKey && finding.needId && needIds.includes(finding.needId))
          note({ code: finding.code, ref: item.id });
      }
      return reject("INSUFFICIENT_CONTEXT", { code: "EXACT_INVENTORY_OFFER_UNCONFIRMED", ref: item.id });
    }
    if (offers.some((entry) => entry && doseKey(entry) !== doseKey(offer)))
      return reject("INVALID_INPUT", { code: "SHARED_DOSE_MISMATCH", ref: item.id });
    const references = needIds.map((needId) => ({ needId, stimulusId: policy.needs[needId].stimulusId }));
    const [primary, ...additional] = references;
    const contributions = [...item.contributions].sort((a, b) => byKey(a.region, b.region)
      || byKey(a.kind, b.kind) || byKey(a.evidenceRef, b.evidenceRef));
    const exercise = compositionExercise(item.id, { ...offer, candidate: option.candidate, familyId: option.familyId,
      contributions }, primary, additional);
    const block = straightCompositionBlock(exercise, offer);
    const allowed = windows.filter(({ id }) => !item.allowedWindowIds || item.allowedWindowIds.includes(id));
    if (!allowed.length) return reject("PROVEN_INFEASIBLE", { code: "NO_WINDOW_FOR_OCCURRENCE", ref: item.id });
    offerTrace.push({
      occurrenceId: item.id,
      candidateKey: selectionCandidateKey(option.candidate),
      combinationRef: offer.combinationRef,
      relations: needIds.flatMap((id) => option.relations.filter(({ needId }) => needId === id)
        .map(({ needId, stimulusId, priorityEvidenceRef, eligibilityEvidenceRefs }) =>
          ({ needId, stimulusId, priorityEvidenceRef, eligibilityEvidenceRefs }))),
    });
    items.push({ id: item.id, block, allowed });
  }
  const reachableDays = new Set(items.flatMap(({ allowed }) => allowed.map(({ day }) => day)));
  if (reachableDays.size < requiredSessions) {
    return reject("PROVEN_INFEASIBLE", {
      code: "INSUFFICIENT_REACHABLE_DAYS", actual: reachableDays.size, expected: requiredSessions,
    });
  }
  items.sort((a, b) => a.allowed.length - b.allowed.length || byKey(a.id, b.id));

  const occupied = new Map<number, { window: Window; session: CompositionSession }>();
  const placements = new Map<string, Window>();
  let limitReached = false;
  let unknownWitness = false;
  let invalidWitness = false;
  const orderedSessions = () => [...occupied.values()].map(({ session }) => session).sort((a, b) => a.day - b.day);
  const search = searchComposition({
    length: items.length,
    *optionsAt(depth) {
      const { id, block, allowed } = items[depth];
      const candidates = [...allowed].sort((a, b) => Number(occupied.has(a.day)) - Number(occupied.has(b.day))
        || a.day - b.day || byKey(a.id, b.id));
      for (const window of candidates) {
        const previous = occupied.get(window.day);
        if (previous && previous.window.id !== window.id) continue;
        const count = occupied.size + Number(!previous);
        if (count > requiredSessions || count + items.length - depth - 1 < requiredSessions) continue;
        if (attempts === input.maxAttempts) { limitReached = true; return; }
        attempts++;
        if (!previous && [...occupied.values()].some((entry) => overlap(window, entry.window))) {
          note({ code: "OVERLAPPING_RESERVED_WINDOWS", ref: window.id });
          continue;
        }
        const session: CompositionSession = { day: window.day, maxSeconds: window.maxSeconds,
          preparationSeconds: window.preparationSeconds, reserveSeconds: window.reserveSeconds,
          blocks: [...previous?.session.blocks ?? [], block] };
        const partial = validateSportPrescription(policy, draftFor(policy, [session]));
        if (!partial.structurallyValid) {
          for (const issue of partial.issues) {
            if (issue.code !== "TIME_BUDGET_EXCEEDED_OR_INVALID") invalidWitness = true;
            note({ code: issue.code, ref: issue.code === "TIME_BUDGET_EXCEEDED_OR_INVALID" ? window.id : id });
          }
          continue;
        }
        yield { id, window, session, previous };
      }
    },
    apply({ id, window, session, previous }) {
      occupied.set(window.day, { window, session });
      placements.set(id, window);
      return () => {
        placements.delete(id);
        if (previous) occupied.set(window.day, previous);
        else occupied.delete(window.day);
      };
    },
    accept() {
      const draft = draftFor(policy, orderedSessions());
      const validation = validateSportPrescription(policy, draft);
      if (!validation.structurallyValid || validation.completeness.status === "NOT_EVALUATED") {
        invalidWitness = true;
        note({ code: "WEEK_VALIDATION_FAILED" });
        return;
      }
      const unmet = validation.completeness.weeks[0].criteria.filter(({ importance, status }) =>
        importance === "required" && status !== "SATISFIED");
      for (const item of unmet) note({
        code: item.status === "UNMET" ? "REQUIRED_CRITERION_UNMET" : "REQUIRED_CRITERION_UNKNOWN",
        ref: item.id, actual: item.actual ?? undefined, expected: item.expected,
      });
      if (unmet.some(({ status }) => status === "UNMET")) return;
      const recoveryReport = recovery ? checkSyntheticRecovery(recovery, placements) : undefined;
      for (const finding of recoveryReport ?? []) {
        if (finding.status === "VETO") note({ code: "RECOVERY_VETO", ref: finding.id });
        if (finding.status === "UNKNOWN") note({ code: "RECOVERY_UNKNOWN", ref: finding.id });
      }
      if (recoveryReport?.some(({ status }) => status === "VETO")) return;
      if (unmet.length || !recoveryReport || recoveryReport.some(({ status }) => status === "UNKNOWN")) {
        unknownWitness = true;
        if (!recoveryReport) note({ code: "RECOVERY_UNKNOWN" });
        return;
      }
      return {
        draft, validation, recovery: recoveryReport,
        allocation: [...placements.entries()].sort(([a], [b]) => byKey(a, b))
          .map(([occurrenceId, window]) => ({ occurrenceId, windowId: window.id, day: window.day })),
      };
    },
    limitReached: () => limitReached,
  });
  if (invalidWitness) return reject("INVALID_INPUT", { code: "INVENTORY_OR_MODEL_INVALID" });
  if (search.status === "LIMIT") return reject("SEARCH_INCONCLUSIVE", { code: "ATTEMPT_LIMIT_REACHED" });
  if (search.status === "EXHAUSTED") return unknownWitness
    ? reject("INSUFFICIENT_CONTEXT")
    : reject("PROVEN_INFEASIBLE", { code: "CLOSED_INVENTORY_EXHAUSTED" });

  const { diagnostics: rejectedAlternatives, ...summary } = result();
  return {
    ...summary, status: "FEASIBLE" as const, optimality: "NOT_EVALUATED" as const,
    rejectedAlternatives, diagnostics: [] as readonly Finding[],
    trace: { inventoryVersion: inventory.version, inventorySourceRef: inventory.sourceRef, snapshotRef: inventory.snapshotRef,
      policy: { ...policy.key }, completionVersion: policy.completion.version, recoveryVersion: recovery?.version,
      recoverySourceRef: recovery?.sourceRef, validUntil: prepared.planning.validity.validUntil, offers: offerTrace },
    ...search.witness,
  };
}
