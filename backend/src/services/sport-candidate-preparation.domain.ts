import type { EligibilityInput, EligibilityResult } from "./exercise-eligibility.domain.ts";
import { validExperimentalDose, type ExperimentalDose } from "./sport-experimental-dose.domain.ts";
import { selectionCandidateKey, type ExerciseSelectionInput } from "./exercise-selection.domain.ts";
import { sameSelectionScope, type SelectionScope } from "./exercise-selection-freshness.domain.ts";
import { linkDocumentaryCandidates, type DocumentaryConfigurationRegistry } from "./sport-objective-policy-review.domain.ts";
import { evaluateSportPlanning, type SportPlanningSnapshot } from "./sport-planning-evaluation.domain.ts";
import type { ResolvedSportPolicy } from "./sport-policy-resolution.domain.ts";
import type { QuantitativeMethod } from "./sport-quantitative-bands.ts";
import { auditRegionalCandidates } from "./sport-regional-review.domain.ts";

type Candidate = Parameters<typeof selectionCandidateKey>[0];
type Priority = ExerciseSelectionInput["policy"]["priorities"][number];
type ScopedPriority = Omit<Extract<Priority, { role: "GENERAL" }>, keyof Candidate>
  | Omit<Extract<Priority, { role: "SPECIALIST" }>, keyof Candidate>;
type Facts = SportPlanningSnapshot["facts"]["data"];
type PlanningPolicy = SportPlanningSnapshot["policy"]["data"];
type Slot = ResolvedSportPolicy["slots"][number];
type ScopedDose = ExperimentalDose & Readonly<{
  method: QuantitativeMethod;
  hypothesisVersion: string;
}>;

export type SyntheticCandidateEvidence = Readonly<{
  candidate: Candidate;
  scope: SelectionScope & Readonly<{ policy: EligibilityResult["policy"] }>;
  approval?: EligibilityInput["approval"];
  evidence: EligibilityInput["evidence"];
  priority?: ScopedPriority;
  family?: Readonly<{ id: string; evidenceRef: string }>;
  doses: readonly ScopedDose[];
}>;

export type CandidatePreparationContext = Readonly<{
  validity: SportPlanningSnapshot["validity"];
  current: Parameters<typeof evaluateSportPlanning>[1];
  at: number;
  facts: Readonly<{
    snapshotRef: string;
    scope: "SYNTHETIC_ONLY";
    equipment?: readonly string[];
    identityVersions: Readonly<Record<string, string>>;
    excludedIdentityIds: readonly string[];
    evidence: readonly SyntheticCandidateEvidence[];
    continuityByNeed?: Facts["continuityByNeed"];
  }>;
}>;

type Diagnostic = Readonly<{ code: string; needId?: string; candidateKey?: string; detail?: string }>;
type ReviewCandidate = ReturnType<typeof linkDocumentaryCandidates>["needs"][number]["candidates"][number];
type Proposal = DocumentaryConfigurationRegistry["proposals"][number];
type PendingCandidate = Readonly<{
  key: string;
  proposal: Proposal;
  slot: Slot;
  candidate: Candidate;
  entry?: SyntheticCandidateEvidence;
}>;

const boundary = { operationallyAuthorized: false, persistableAsPlan: false } as const;
const relationKey = (needId: string, key: string) => JSON.stringify([needId, key]);

function verificationRequirements(proposal: Proposal): EligibilityInput["policy"]["requirements"] {
  return Object.fromEntries(proposal.requiredVerification.map((source) => [source, {
    kind: source === "accredited_assessment" ? "competence" : "contextual", required: true, allowedSources: [source],
  }]));
}

function contextualCandidate(
  proposal: Proposal, link: ReviewCandidate, slot: Slot, context: CandidatePreparationContext,
  evidence: ReadonlyMap<string, SyntheticCandidateEvidence>, seen: Set<string>, diagnostics: Diagnostic[],
): PendingCandidate | undefined {
  const { facts, validity: { snapshot } } = context;
  const { identityId, configuration } = link;
  const issue = (code: string, candidateKey = configuration.id) =>
    diagnostics.push({ code, needId: slot.id, candidateKey });
  const version = Object.hasOwn(facts.identityVersions, identityId) ? facts.identityVersions[identityId] : undefined;
  if (!version?.trim()) {
    issue("IDENTITY_VERSION_UNKNOWN");
    return;
  }
  const candidate = { identity: { id: identityId, version }, configuration };
  const key = selectionCandidateKey(candidate);
  const evidenceKey = relationKey(slot.id, key);
  seen.add(evidenceKey);
  const supplied = evidence.get(evidenceKey);
  const expectedScope = { ...snapshot.scope, needId: slot.id, stimulusId: slot.stimulusId };
  const entry = supplied && sameSelectionScope(supplied.scope, expectedScope)
    && supplied.scope.policy.id === snapshot.policy.id && supplied.scope.policy.version === snapshot.policy.version
    ? supplied : undefined;
  if (supplied && !entry) issue("EVIDENCE_SCOPE_MISMATCH", key);
  if (!facts.equipment || proposal.equipment.some((item) => !facts.equipment?.includes(item))) {
    issue(facts.equipment ? "EQUIPMENT_UNAVAILABLE" : "EQUIPMENT_UNKNOWN", key);
    return;
  }
  if (!entry) issue("CONTEXT_EVIDENCE_MISSING", key);
  return { key, proposal, slot, candidate, entry };
}

function prepareDoses(
  { slot, key, entry }: PendingCandidate, quantitativeVersion: string, diagnostics: Diagnostic[],
) {
  const doses = entry?.doses ?? [];
  const issue = (code: string) => diagnostics.push({ code, needId: slot.id, candidateKey: key });
  if (!doses.length) issue("EXPERIMENTAL_DOSE_MISSING");
  const counts = new Map<string, number>();
  for (const { combinationRef } of doses) counts.set(combinationRef, (counts.get(combinationRef) ?? 0) + 1);
  const accepted: ScopedDose[] = [];
  for (const dose of [...doses].sort((a, b) => a.combinationRef < b.combinationRef ? -1 : Number(a.combinationRef > b.combinationRef))) {
    const method = slot.methods.find((item) => item.method === dose.method);
    if (counts.get(dose.combinationRef) !== 1) issue("AMBIGUOUS_EXPERIMENTAL_DOSE");
    else if (!method || dose.hypothesisVersion !== quantitativeVersion) issue("DOSE_METHOD_OR_VERSION_UNSUPPORTED");
    else if (!validExperimentalDose(dose, method.band)) issue("INVALID_EXPERIMENTAL_DOSE");
    else accepted.push(structuredClone(dose));
  }
  return accepted;
}

export function prepareSportCandidates(
  policy: ResolvedSportPolicy, registry: DocumentaryConfigurationRegistry, context: CandidatePreparationContext,
) {
  const { validity, current, at, facts } = context;
  const { snapshot } = validity;
  const diagnostics: Diagnostic[] = [];
  const reject = (code: string, detail?: string) =>
    ({ ...boundary, status: "CANDIDATES_NOT_PREPARED" as const, diagnostics: [{ code, detail }] });
  if (facts.scope !== "SYNTHETIC_ONLY" || facts.snapshotRef !== snapshot.snapshotRef
    || !snapshot.scope.contextRef.trim()
    || snapshot.scope.objectiveId !== policy.prescription.objective
    || snapshot.scope.levelId !== policy.documentaryNeeds.level
    || snapshot.policy.id !== policy.prescription.key.id || snapshot.policy.version !== policy.prescription.key.version) {
    return reject("PREPARATION_CONTEXT_MISMATCH");
  }

  let review;
  try {
    review = linkDocumentaryCandidates(policy.documentaryNeeds, registry);
  } catch (error) {
    return reject("DOCUMENTARY_REGISTRY_INCOHERENT", error instanceof Error ? error.message : undefined);
  }
  const regionalReview = auditRegionalCandidates(review);
  const evidence = new Map<string, SyntheticCandidateEvidence>();
  for (const entry of facts.evidence) {
    const key = relationKey(entry.scope.needId, selectionCandidateKey(entry.candidate));
    if (evidence.has(key)) return reject("DUPLICATE_CONTEXT_EVIDENCE");
    evidence.set(key, entry);
  }
  const excludedIdentityIds = [...new Set([
    ...facts.excludedIdentityIds,
    ...registry.blocked.filter(({ reason }) => reason === "PREVENTIVE_EXCLUSION").map(({ identityId }) => identityId),
  ])].sort();
  const proposals = new Map(registry.proposals.map((proposal) => [proposal.configuration.id, proposal]));
  const seen = new Set<string>();
  const pendingByNeed = new Map<string, PendingCandidate[]>();
  const needs: Record<string, PlanningPolicy["needs"][string]> = {};
  const selectionByNeed: Record<string, PlanningPolicy["selectionByNeed"][string]> = {};
  const candidatesByNeed: Record<string, Facts["candidatesByNeed"][string]> = {};

  for (const slot of policy.slots.filter(({ active }) => active)) {
    needs[slot.id] = { kind: slot.required ? "required" : "complementary" };
    const documentary = review.needs.find(({ needId }) => needId === slot.needId)
      ?.candidates.filter(({ proposedRoles }) => proposedRoles.includes(slot.role)) ?? [];
    if (!documentary.length) diagnostics.push({ code: "DOCUMENTARY_CANDIDATE_MISSING", needId: slot.id });
    const pending = documentary.flatMap((link) => {
      const proposal = proposals.get(link.configuration.id);
      if (!proposal) return [];
      const candidate = contextualCandidate(proposal, link, slot, context, evidence, seen, diagnostics);
      return candidate ? [candidate] : [];
    });
    pendingByNeed.set(slot.id, pending);
    candidatesByNeed[slot.id] = pending.map(({ candidate, entry, proposal }) => ({
      ...candidate, approval: entry?.approval, evidence: entry?.evidence ?? [], requirements: verificationRequirements(proposal),
    }));
    selectionByNeed[slot.id] = {
      ordering: "ADEQUACY_THEN_CONTINUITY_V1", stimulusId: slot.stimulusId,
      priorities: pending.flatMap(({ candidate, entry }) => entry?.priority ? [{ ...entry.priority, ...candidate }] : []),
    };
  }
  for (const [key, entry] of [...evidence].sort(([a], [b]) => a < b ? -1 : 1)) {
    if (!seen.has(key)) {
      diagnostics.push({ code: "NO_EXACT_ACTIVE_DOCUMENTARY_LINK", needId: entry.scope.needId, candidateKey: selectionCandidateKey(entry.candidate) });
    }
  }
  const planning = evaluateSportPlanning({
    validity,
    policy: { snapshotRef: snapshot.snapshotRef, data: { ...policy.prescription.key, context: snapshot.scope, needs, selectionByNeed, cycleCheckIds: [] } },
    facts: { snapshotRef: facts.snapshotRef, data: {
      candidatesByNeed, excludedIdentityIds, requestedContextIds: [], continuityByNeed: facts.continuityByNeed,
    } },
  }, current, at);
  if (planning.status === "STALE_SNAPSHOT" || planning.status === "INCOHERENT_SNAPSHOT") {
    return { ...boundary, status: "CANDIDATES_NOT_PREPARED" as const, planning, diagnostics };
  }

  const options = new Map<string, {
    candidate: Candidate;
    relations: Array<{
      needId: string; stimulusId: string; documentaryNeedId: string; family?: SyntheticCandidateEvidence["family"];
      methods: readonly QuantitativeMethod[];
      adequacy: "SUITABLE" | "PREFERRED";
      continuityEvidenceRef?: string;
      priorityEvidenceRef: string; eligibilityEvidenceRefs: readonly string[]; doses: readonly ScopedDose[];
    }>;
  }>();
  for (const { needId, selection } of planning.needs) {
    if (selection?.status !== "ORDERED") {
      diagnostics.push({ code: selection?.status ?? "SELECTION_MISSING", needId });
      continue;
    }
    const pending = pendingByNeed.get(needId) ?? [];
    for (const ranked of selection.ranking) {
      const key = selectionCandidateKey(ranked.candidate);
      const item = pending.find((entry) => entry.key === key);
      const assessment = planning.assessments.find((entry) => entry.needId === needId && selectionCandidateKey(entry) === key);
      if (!item || !assessment) return reject("ORDERED_CANDIDATE_WITHOUT_CONTEXT", key);
      const suppliedFamily = item.entry?.family;
      const family = suppliedFamily?.id.trim() && suppliedFamily.evidenceRef.trim() ? { ...suppliedFamily } : undefined;
      if (!family) diagnostics.push({ code: "FAMILY_UNCONFIRMED", needId, candidateKey: key });
      const doses = prepareDoses(item, policy.quantitativeVersion, diagnostics);
      const option = options.get(key) ?? { candidate: ranked.candidate, relations: [] };
      option.relations.push({
        needId, stimulusId: item.slot.stimulusId, documentaryNeedId: item.slot.needId,
        methods: item.slot.methods.map(({ method }) => method),
        adequacy: ranked.adequacy,
        continuityEvidenceRef: ranked.continuityEvidenceRef,
        family,
        priorityEvidenceRef: ranked.priorityEvidenceRef, eligibilityEvidenceRefs: assessment.evidenceRefs, doses,
      });
      options.set(key, option);
    }
  }
  const orderedOptions = [...options.values()].map(({ candidate, relations }) => {
    const families = new Set(relations.flatMap(({ family }) => family ? [family.id] : []));
    if (families.size > 1) diagnostics.push({ code: "CONFLICTING_FAMILY", candidateKey: selectionCandidateKey(candidate) });
    return {
      candidate,
      familyId: families.size === 1 ? [...families][0] : undefined,
      relations: relations.map((relation) => ({
        ...relation, offers: relation.family && families.size === 1 ? relation.doses : [],
      })),
      regionalProposals: regionalReview.regions.flatMap(({ region, candidates }) => candidates
        .filter((entry) => entry.identityId === candidate.identity.id
          && entry.configurationId === candidate.configuration.id && entry.configurationVersion === candidate.configuration.version)
        .map(({ intent, sourceRefs }) => ({ region, intent, sourceRefs }))),
    };
  }).sort((a, b) => selectionCandidateKey(a.candidate) < selectionCandidateKey(b.candidate) ? -1 : 1);
  const offeredNeeds = new Set(orderedOptions.flatMap(({ relations }) =>
    relations.filter(({ offers }) => offers.length).map(({ needId }) => needId)));
  const missing = planning.needs.filter(({ required, needId }) => required && !offeredNeeds.has(needId));
  diagnostics.push(...missing.map(({ needId }) => ({ needId, code: "REQUIRED_EXPERIMENTAL_OFFER_MISSING" })));
  return {
    ...boundary, status: missing.length ? "CANDIDATES_DIAGNOSTIC_ONLY" as const : "CANDIDATES_PREPARED" as const,
    review, planning, options: orderedOptions, diagnostics,
  };
}
