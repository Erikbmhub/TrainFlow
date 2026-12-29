import { selectionCandidateKey } from "./exercise-selection.domain.ts";
import { prepareSportCandidates, type CandidatePreparationContext } from "./sport-candidate-preparation.domain.ts";
import { searchComposition } from "./sport-composition-search.domain.ts";
import { experimentalDoseKey, type ExperimentalDose } from "./sport-experimental-dose.domain.ts";
import type { DocumentaryConfigurationRegistry } from "./sport-objective-policy-review.domain.ts";
import type { ResolvedSportPolicy } from "./sport-policy-resolution.domain.ts";
import type { InventoryOccurrence, MuscleContribution, NeedReference, PrescriptionDraft, PrescriptionPolicy, TracedPrescriptionExercise } from "./sport-prescription.types.ts";
import { validatePrescriptionPolicy, validateSportPrescription } from "./sport-prescription-validation.domain.ts";
import { weeklyGroupFrequencyCriteria, weeklyGroupFrequencyVersion } from "./sport-weekly-coverage.ts";
import { validWeeklyDelivery, weeklyDeliveryBlocks, type SyntheticWeeklyDelivery } from "./sport-weekly-delivery.domain.ts";
import { checkSyntheticRecovery, unknownPreferredRecovery, validSyntheticRecovery, type ReservedWindow, type SyntheticRecovery } from "./sport-weekly-recovery.domain.ts";
import { byKey, compareSyntheticAssignmentScores, scoreSyntheticWeek, validWeeklyOptimization, type SyntheticWeeklyOptimization } from "./sport-weekly-score.domain.ts";

export { compareSyntheticAssignmentScores, type SyntheticAssignmentScore } from "./sport-weekly-score.domain.ts";

type Candidate = Parameters<typeof selectionCandidateKey>[0];
export type CompositionSession = Extract<PrescriptionDraft, { schemaVersion: 2 }>["weeks"][number]["sessions"][number];
type Window = Omit<CompositionSession, "blocks"> & ReservedWindow & Readonly<{ id: string }>;

export type TrainingJourney = Readonly<{
  id: `A${number}`;
  occurrenceIds: readonly string[];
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
  journeys?: readonly TrainingJourney[];
  recovery: SyntheticRecovery | null;
  optimization?: SyntheticWeeklyOptimization;
  delivery?: SyntheticWeeklyDelivery;
  maxAttempts: number;
}>;

const boundary = { operationallyAuthorized: false, persistableAsPlan: false } as const;

export function straightCompositionBlock(exercise: TracedPrescriptionExercise, dose: ExperimentalDose) {
  return {
    method: "straight" as const, exercise, betweenRoundsSeconds: dose.pauseSeconds,
    transitionAfterSeconds: dose.transitionSeconds,
  };
}

export function compositionExercise(
  occurrenceId: string, offer: ExperimentalDose & Readonly<{ candidate: Candidate; familyId: string; contributions: readonly MuscleContribution[] }>,
  primary: NeedReference, alsoSatisfies: readonly NeedReference[] = [],
): TracedPrescriptionExercise {
  return {
    ...structuredClone(offer.dose), ...primary,
    familyId: offer.familyId,
    occurrence: {
      id: occurrenceId,
      candidate: { identity: { ...offer.candidate.identity }, configuration: { ...offer.candidate.configuration } },
      combinationRef: offer.combinationRef,
      alsoSatisfies: alsoSatisfies.map((reference) => ({ ...reference })),
    },
    contributions: offer.contributions.map((entry) => ({ ...entry })),
    sets: Array.from({ length: offer.sets }, (_, index) => ({
      id: JSON.stringify([occurrenceId, index + 1]), workSeconds: offer.workSeconds,
    })),
  };
}

export function draftFor(
  policy: PrescriptionPolicy,
  sessions: readonly CompositionSession[],
): PrescriptionDraft {
  return {
    schemaVersion: policy.schemaVersion,
    policy: { ...policy.key },
    weeks: [{ week: 1, sessions }],
  };
}

function overlap(a: Window, b: Window): boolean {
  if (a.startsAtSeconds === undefined || b.startsAtSeconds === undefined) return false;
  return a.startsAtSeconds < b.startsAtSeconds + b.maxSeconds
    && b.startsAtSeconds < a.startsAtSeconds + a.maxSeconds;
}

export function validWeeklyAvailability(availability: SyntheticWeeklyAssignmentInput["availability"]): boolean {
  if (availability.status === "UNKNOWN") return true;
  return availability.status === "CONFIRMED"
    && new Set(availability.windows.map(({ id }) => id)).size === availability.windows.length
    && availability.windows.every(({ id, day, preparationSeconds, reserveSeconds, maxSeconds, startsAtSeconds }) =>
      id.trim() && Number.isSafeInteger(day) && day >= 1 && day <= 7
      && Number.isSafeInteger(maxSeconds) && maxSeconds >= 1
      && Number.isSafeInteger(preparationSeconds) && preparationSeconds >= 0
      && Number.isSafeInteger(reserveSeconds) && reserveSeconds >= 0
      && (startsAtSeconds === undefined || (Number.isSafeInteger(startsAtSeconds)
        && Number.isSafeInteger(startsAtSeconds + maxSeconds))));
}

type Finding = Readonly<{ code: string; ref?: string; actual?: number; expected?: number }>;

export function composeSyntheticWeeklyAssignment(input: SyntheticWeeklyAssignmentInput) {
  const { context, inventory, availability, journeys, recovery, optimization } = input;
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
  const searchMetrics = {
    sameDayWindow: 0, sessionCount: 0, journeyPlacement: 0, overlap: 0, recoveryVeto: 0, timeBudget: 0,
    partialValidations: 0, terminalValidations: 0, feasibleWitnesses: 0,
  };
  const result = () => ({
    ...boundary, attempts, searchMetrics,
    diagnostics: [...findings.entries()].sort(([a], [b]) => byKey(a, b)).map(([, item]) => item),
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
    || (input.delivery && (journeys || !validWeeklyDelivery(input.delivery, inventory.snapshotRef, occurrenceIds)))
    || sessionCriterion?.kind !== "sessions" || ![3, 4, 5, 6].includes(sessionCriterion.count)
    || timeCriterion?.kind !== "session_time" || ![3600, 5400].includes(timeCriterion.maxSeconds)
    || (recovery !== null && !validSyntheticRecovery(recovery, occurrenceIds))) {
    return reject("INVALID_INPUT", { code: "INVALID_WEEKLY_ASSIGNMENT" });
  }
  const requiredSessions = sessionCriterion.count;
  const maxSessionSeconds = timeCriterion.maxSeconds;
  const journeyOrder = journeys?.flatMap(({ occurrenceIds }) => occurrenceIds) ?? [];
  if (journeys && (journeys.length !== requiredSessions
    || journeys.some(({ id, occurrenceIds }, index) => id !== `A${index + 1}` || !occurrenceIds.length)
    || journeyOrder.length !== occurrenceIds.size || new Set(journeyOrder).size !== journeyOrder.length
    || journeyOrder.some((id) => !occurrenceIds.has(id)))) {
    return reject("INVALID_INPUT", { code: "INVALID_JOURNEY_SEQUENCE" });
  }
  const journeyByOccurrence = new Map(journeys?.flatMap(({ occurrenceIds }, index) =>
    occurrenceIds.map((id) => [id, index] as const)));
  if (inventory.occurrences.some(({ id, needId, additionalNeedIds, combinationRef, contributions }) =>
    !id.trim() || !combinationRef.trim() || !Object.hasOwn(basePolicy.needs, needId)
      || (additionalNeedIds ?? []).some((id) => !Object.hasOwn(basePolicy.needs, id))
      || new Set([needId, ...additionalNeedIds ?? []]).size !== 1 + (additionalNeedIds?.length ?? 0)
      || contributions.some(({ evidenceRef }) => !evidenceRef.trim()))) {
    return reject("INVALID_INPUT", { code: "INVALID_INVENTORY_OCCURRENCE" });
  }
  const needIdsByOccurrence = new Map(inventory.occurrences.map(({ id, needId, additionalNeedIds }) =>
    [id, [needId, ...additionalNeedIds ?? []]]));
  if ((!optimization && recovery?.rules.some(({ importance }) => importance === "preferred"))
    || (optimization && !validWeeklyOptimization(optimization, needIdsByOccurrence, basePolicy.needs))) {
    return reject("INVALID_INPUT", { code: "INVALID_WEEKLY_OPTIMIZATION" });
  }
  if (!validWeeklyAvailability(availability)) {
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
  const policy = {
    ...basePolicy,
    completion: { ...basePolicy.completion, version: weeklyGroupFrequencyVersion,
      criteria: [...basePolicy.completion.criteria, ...weeklyGroupFrequencyCriteria()] },
  };
  const options = new Map(prepared.options.map((option) => [selectionCandidateKey(option.candidate), option]));
  const excluded = new Set([
    ...context.facts.excludedIdentityIds,
    ...input.registry.blocked.filter(({ reason }) => reason === "PREVENTIVE_EXCLUSION").map(({ identityId }) => identityId),
  ]);
  const sortedInventory = [...inventory.occurrences].sort((a, b) => byKey(a.id, b.id));
  const vetoed = sortedInventory.find(({ candidate }) => excluded.has(candidate.identity.id));
  if (vetoed) return reject("PROVEN_INFEASIBLE", { code: "FIXED_OCCURRENCE_EXCLUDED", ref: vetoed.id });
  const items: { id: string; block: ReturnType<typeof straightCompositionBlock>; allowed: Window[];
    canonicalOffer: string; role: string }[] = [];
  const adequacyDeficits: Parameters<typeof scoreSyntheticWeek>[0]["adequacyDeficits"][number][] = [];
  const confirmedContinuity = new Map<string, string>();
  const priorityNeeds = new Set(basePolicy.completion.criteria.flatMap((criterion) =>
    criterion.kind === "need" && criterion.importance === "required" ? [criterion.needId] : []));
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
    if (offers.some((entry) => entry && experimentalDoseKey(entry) !== experimentalDoseKey(offer)))
      return reject("INVALID_INPUT", { code: "SHARED_DOSE_MISMATCH", ref: item.id });
    for (const relation of option.relations.filter(({ needId }) => needIds.includes(needId))) {
      if (priorityNeeds.has(relation.needId) && relation.adequacy !== "PREFERRED") {
        adequacyDeficits.push({ occurrenceId: item.id, needId: relation.needId, evidenceRef: relation.priorityEvidenceRef });
      }
      if (relation.continuityEvidenceRef) {
        confirmedContinuity.set(JSON.stringify([item.id, relation.needId]), relation.continuityEvidenceRef);
      }
    }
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
    items.push({ id: item.id, block, allowed, role: policy.needs[item.needId].role,
      canonicalOffer: JSON.stringify([candidateKey, item.combinationRef, experimentalDoseKey(offer)]) });
  }
  const reachableDays = new Set(items.flatMap(({ allowed }) => allowed.map(({ day }) => day)));
  if (reachableDays.size < requiredSessions) {
    return reject("PROVEN_INFEASIBLE", {
      code: "INSUFFICIENT_REACHABLE_DAYS", actual: reachableDays.size, expected: requiredSessions,
    });
  }
  const positionByOccurrence = new Map(journeyOrder.map((id, index) => [id, index]));
  items.sort((a, b) => journeys
    ? positionByOccurrence.get(a.id)! - positionByOccurrence.get(b.id)!
    : a.allowed.length - b.allowed.length || byKey(a.id, b.id));
  const canonicalOffers = new Map(items.map(({ id, canonicalOffer }) => [id, canonicalOffer]));
  const delivery = weeklyDeliveryBlocks(items, input.delivery);
  if (delivery.issue) return reject("INVALID_INPUT", { code: delivery.issue });
  const units = delivery.blocks;
  const unavailablePair = units.find(({ allowed }) => !allowed.length);
  if (unavailablePair) return reject("PROVEN_INFEASIBLE", {
    code: "NO_COMMON_SUPERSET_WINDOW", ref: unavailablePair.ids[0],
  });
  const orderByBlock = new Map(units.map(({ block, order }) => [block, order]));
  const ignoredRecovery = new Set(optimization && recovery
    ? unknownPreferredRecovery(recovery, new Map(items.map(({ id, allowed }) => [id, allowed]))) : []);
  const continuity = [...optimization?.continuity ?? []].sort((a, b) =>
    byKey(a.occurrenceId, b.occurrenceId) || byKey(a.needId, b.needId));
  const comparable = continuity.filter(({ occurrenceId, needId, evidenceRef }) =>
    confirmedContinuity.get(JSON.stringify([occurrenceId, needId])) === evidenceRef);
  const unknownContinuity = continuity.filter((rule) => !comparable.includes(rule));
  const emphasisCriteria = basePolicy.profile.emphasis.map((region) => ({
    region, ids: basePolicy.completion.criteria.flatMap((criterion) =>
      criterion.kind === "frequency" && criterion.importance === "preferred" && criterion.region === region ? [criterion.id] : []),
  }));
  const preferredNeedIds = new Set(basePolicy.completion.criteria.flatMap((criterion) =>
    criterion.kind === "need" && criterion.importance === "preferred" ? [criterion.id] : []));

  const occupied = new Map<number, { window: Window; session: CompositionSession }>();
  const placements = new Map<string, Window>();
  const requiredRecoveryByOccurrence = new Map(items.map(({ id }) => [id, recovery?.rules.filter(
    ({ first, second, importance }) => importance !== "preferred"
      && ((first.kind === "occurrence" && first.id === id) || (second.kind === "occurrence" && second.id === id)),
  ) ?? []]));
  let limitReached = false;
  let unknownWitness = false;
  let invalidWitness = false;
  const orderedSessions = () => [...occupied.values()].map(({ session }) => input.delivery
    ? { ...session, blocks: [...session.blocks].sort((a, b) => orderByBlock.get(a)! - orderByBlock.get(b)!) }
    : session).sort((a, b) => a.day - b.day);
  function validateWitness() {
    searchMetrics.terminalValidations++;
    const sessions = orderedSessions();
    const draft = draftFor(policy, sessions);
    const validation = validateSportPrescription(policy, draft);
    if (!validation.structurallyValid || validation.completeness.status === "NOT_EVALUATED") {
      invalidWitness = true;
      note({ code: "WEEK_VALIDATION_FAILED" });
      return;
    }
    const criteria = validation.completeness.weeks[0].criteria;
    const unmet = criteria.filter(({ importance, status }) => importance === "required" && status !== "SATISFIED");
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
    const allocation = [...placements.entries()].sort(([a], [b]) => byKey(a, b))
      .map(([occurrenceId, window]) => ({ occurrenceId, windowId: window.id, day: window.day }));
    const journeySchedule = sessions.map(({ day, blocks }, index) => {
      const journey: TrainingJourney = {
        id: `A${index + 1}`,
        occurrenceIds: blocks.flatMap((block) => (block.method === "straight" ? [block.exercise] : block.components)
          .map(({ occurrence }) => occurrence.id)),
      };
      return { journey, day, windowId: occupied.get(day)!.window.id };
    });
    const witness = {
      draft, validation, recovery: recoveryReport, allocation,
      journeys: journeySchedule.map(({ journey }) => journey),
      journeySchedule: journeySchedule.map(({ journey, day, windowId }) => ({ journeyId: journey.id, day, windowId })),
    };
    searchMetrics.feasibleWitnesses++;
    if (!optimization) return { ...witness, score: undefined };
    // Order of the materialized blocks and their exact components.
    const key = JSON.stringify(journeySchedule.map(({ journey, windowId }) =>
      [windowId, journey.occurrenceIds.map((id) => [id, canonicalOffers.get(id)])]));
    const emphasis = emphasisCriteria.map(({ region, ids }) =>
      ({ region, criteria: criteria.filter(({ id }) => ids.includes(id)) }));
    const score = scoreSyntheticWeek({
      optimization, key, adequacyDeficits, recovery: recoveryReport, unknownRecovery: ignoredRecovery,
      days: new Map(allocation.map(({ occurrenceId, day }) => [occurrenceId, day])),
      continuity: comparable, preferredNeeds: criteria.filter(({ id }) => preferredNeedIds.has(id)),
      emphasis, budgets: validation.weeks[0].budgets,
    });
    return { ...witness, score };
  }
  let best: ReturnType<typeof validateWitness>;
  const search = searchComposition({
    length: units.length,
    *optionsAt(depth) {
      const { ids, block, allowed, preparationSeconds } = units[depth];
      const [id] = ids;
      // On reallocation items are traversed in the fixed journey/block order.
      const priorId = units[depth - 1]?.ids[0];
      const priorWindow = journeys && priorId ? placements.get(priorId) : undefined;
      const continuesJourney = priorId && journeyByOccurrence.get(priorId) === journeyByOccurrence.get(id);
      const candidates = [...allowed].sort((a, b) => Number(occupied.has(a.day)) - Number(occupied.has(b.day))
        || a.day - b.day || byKey(a.id, b.id));
      for (const window of candidates) {
        if (priorWindow && (continuesJourney ? window.id !== priorWindow.id : window.day <= priorWindow.day)) {
          searchMetrics.journeyPlacement++;
          continue;
        }
        const previous = occupied.get(window.day);
        if (previous && previous.window.id !== window.id) {
          searchMetrics.sameDayWindow++;
          continue;
        }
        const count = occupied.size + Number(!previous);
        if (count > requiredSessions || count + units.length - depth - 1 < requiredSessions) {
          searchMetrics.sessionCount++;
          continue;
        }
        if (attempts === input.maxAttempts) { limitReached = true; return; }
        attempts++;
        if (!previous && [...occupied.values()].some((entry) => overlap(window, entry.window))) {
          searchMetrics.overlap++;
          note({ code: "OVERLAPPING_RESERVED_WINDOWS", ref: window.id });
          continue;
        }
        const session: CompositionSession = { day: window.day, maxSeconds: window.maxSeconds,
          preparationSeconds: (previous?.session.preparationSeconds ?? window.preparationSeconds) + preparationSeconds,
          reserveSeconds: window.reserveSeconds,
          blocks: [...previous?.session.blocks ?? [], block] };
        searchMetrics.partialValidations++;
        const partial = validateSportPrescription(policy, draftFor(policy, [session]));
        if (!partial.structurallyValid) {
          if (partial.issues.some(({ code }) => code === "TIME_BUDGET_EXCEEDED_OR_INVALID")) searchMetrics.timeBudget++;
          for (const issue of partial.issues) {
            if (issue.code !== "TIME_BUDGET_EXCEEDED_OR_INVALID") invalidWitness = true;
            note({ code: issue.code, ref: issue.code === "TIME_BUDGET_EXCEEDED_OR_INVALID" ? window.id : id });
          }
          continue;
        }
        const rules = [...new Set(ids.flatMap((id) => requiredRecoveryByOccurrence.get(id) ?? []))];
        if (recovery && rules.length) {
          // Both interval anchors, once known, stay fixed in every descendant.
          // Missing anchors and preferences never justify pruning.
          const proposed = new Map(placements);
          for (const id of ids) proposed.set(id, window);
          const vetoes = checkSyntheticRecovery({ ...recovery, rules }, proposed)
            .filter(({ status }) => status === "VETO");
          if (vetoes.length) {
            searchMetrics.recoveryVeto++;
            for (const veto of vetoes) note({ code: "RECOVERY_VETO", ref: veto.id });
            continue;
          }
        }
        yield { ids, window, session, previous };
      }
    },
    apply({ ids, window, session, previous }) {
      occupied.set(window.day, { window, session });
      for (const id of ids) placements.set(id, window);
      return () => {
        for (const id of ids) placements.delete(id);
        if (previous) occupied.set(window.day, previous);
        else occupied.delete(window.day);
      };
    },
    accept() {
      const witness = validateWitness();
      if (!optimization) return witness;
      if (witness?.score && (!best?.score || compareSyntheticAssignmentScores(witness.score, best.score) < 0))
        best = witness;
      return undefined;
    },
    limitReached: () => limitReached,
  });
  if (invalidWitness) return reject("INVALID_INPUT", { code: "INVENTORY_OR_MODEL_INVALID" });
  const witness = search.status === "FOUND" ? search.witness : best;
  if (!witness && search.status === "LIMIT") return reject("SEARCH_INCONCLUSIVE", { code: "ATTEMPT_LIMIT_REACHED" });
  if (!witness) return unknownWitness
    ? reject("INSUFFICIENT_CONTEXT")
    : reject("PROVEN_INFEASIBLE", { code: "CLOSED_INVENTORY_EXHAUSTED" });

  const { diagnostics: rejectedAlternatives, ...summary } = result();
  const preferenceUncertainty = witness.score && {
    recoveryRuleIds: [...ignoredRecovery],
    continuity: unknownContinuity,
    regionsWithoutCriterion: emphasisCriteria.filter(({ ids }) => !ids.length).map(({ region }) => region),
    regionalCriteria: witness.score.details.regionalDeficits.flatMap(({ criteria }) =>
      criteria.filter(({ actual }) => actual === null).map(({ id }) => id)),
  };
  const incompleteContext = unknownWitness || (preferenceUncertainty
    && Object.values(preferenceUncertainty).some((entries) => entries.length));
  const optimality = !optimization ? "NOT_EVALUATED" as const : search.status === "LIMIT" ? "SEARCH_LIMITED" as const
    : incompleteContext ? "CONTEXT_LIMITED" as const : "PROVEN_OPTIMAL" as const;
  const { score, ...validatedAssignment } = witness;
  return {
    ...summary, status: "FEASIBLE" as const, optimality,
    ...(optimization && { score, searchComplete: search.status === "EXHAUSTED", preferenceUncertainty }),
    rejectedAlternatives, diagnostics: [] as readonly Finding[],
    trace: { inventoryVersion: inventory.version, inventorySourceRef: inventory.sourceRef, snapshotRef: inventory.snapshotRef,
      policy: { ...policy.key }, completionVersion: policy.completion.version, recoveryVersion: recovery?.version,
      recoverySourceRef: recovery?.sourceRef, validUntil: prepared.planning.validity.validUntil, offers: offerTrace,
      ...(input.delivery && { preparations: delivery.preparations.map((preparation) => ({
        ...preparation, day: witness.allocation.find(({ occurrenceId }) => occurrenceId === preparation.id)!.day,
      })) }) },
    ...validatedAssignment,
  };
}
