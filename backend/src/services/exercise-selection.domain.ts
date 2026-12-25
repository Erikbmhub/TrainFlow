import type { StructuralCoverage } from "./exercise-coverage.domain.ts";
import type { EligibilityResult } from "./exercise-eligibility.domain.ts";
import {
  checkSelectionFreshness,
  sameSelectionScope,
  type SelectionScope,
  type SelectionSnapshot,
  type SelectionValidity,
} from "./exercise-selection-freshness.domain.ts";

type CandidateKey = Pick<EligibilityResult, "identity" | "configuration">;
type PolicyKey = EligibilityResult["policy"];
type Adequacy = "PREFERRED" | "SUITABLE" | "UNSUITABLE";

type Priority = CandidateKey & Readonly<{
  adequacy: Adequacy;
  evidenceRef?: string;
}> & Readonly<{ role: "GENERAL" } | { role: "SPECIALIST"; specializationId: string }>;

type SelectionPolicy = PolicyKey & Readonly<{
  ordering: "ADEQUACY_THEN_CONTINUITY_V1";
  scope: SelectionScope;
  requestedSpecializationId?: string;
  priorities: readonly Priority[];
}>;

type Continuity = CandidateKey & Readonly<{
  comparability: "CONFIRMED" | "INCOMPATIBLE" | "UNKNOWN";
  evidenceRef?: string;
}>;

export type ExerciseSelectionInput = Readonly<{
  validity: SelectionValidity;
  currentSnapshot: SelectionSnapshot;
  at: number;
  policy: SelectionPolicy;
  assessments: readonly EligibilityResult[];
  coverage?: StructuralCoverage;
  continuity?: Continuity;
}>;

type RankedCandidate = Readonly<{
  candidate: CandidateKey;
  adequacy: Exclude<Adequacy, "UNSUITABLE">;
  priorityEvidenceRef: string;
  continuityEvidenceRef?: string;
}>;

type Criterion = "STIMULUS_ADEQUACY" | "COMPARABLE_CONTINUITY" | "STABLE_TECHNICAL_KEY";

type CandidateFinding = Readonly<{
  candidate: CandidateKey;
  code: "NOT_ELIGIBLE" | "ELIGIBILITY_UNCONFIRMED" | "PRIORITY_MISSING"
    | "PRIORITY_AMBIGUOUS" | "PRIORITY_EVIDENCE_MISSING" | "STIMULUS_UNSUITABLE"
    | "SPECIALIZATION_NOT_REQUESTED" | "CONTINUITY_UNVERIFIED";
}>;

type SelectionResult = Readonly<{
  status: "CONTEXT_STALE" | "POLICY_OUT_OF_SCOPE" | "PRIORITY_INCOMPLETE" | "NO_SUITABLE_CANDIDATE" | "ORDERED";
  scope: SelectionScope;
  policy: PolicyKey;
  validity: SelectionValidity;
  freshness: ReturnType<typeof checkSelectionFreshness>;
  coverage: StructuralCoverage["status"] | "COVERAGE_NOT_CONFIRMED";
  ordering: SelectionPolicy["ordering"];
  criteria: readonly Criterion[];
  eligibleCandidates: readonly CandidateKey[];
  ranking: readonly RankedCandidate[];
  preferences: readonly Readonly<{ preferred: CandidateKey; over: CandidateKey; criterion: Criterion }>[];
  findings: readonly CandidateFinding[];
}>;

export function selectionCandidateKey({ identity, configuration }: CandidateKey): string {
  return JSON.stringify([identity.id, identity.version, configuration.id, configuration.version]);
}

function compareKeys(left: string, right: string): number {
  return left < right ? -1 : Number(left > right);
}

function copyCandidate({ identity, configuration }: CandidateKey): CandidateKey {
  return {
    identity: { id: identity.id, version: identity.version },
    configuration: { id: configuration.id, version: configuration.version },
  };
}

function samePolicy(left: PolicyKey, right: PolicyKey): boolean {
  return left.id === right.id && left.version === right.version;
}

function rankingCriterion(left: RankedCandidate, right: RankedCandidate): Criterion {
  if (left.adequacy !== right.adequacy) return "STIMULUS_ADEQUACY";
  if (Boolean(left.continuityEvidenceRef) !== Boolean(right.continuityEvidenceRef)) return "COMPARABLE_CONTINUITY";
  return "STABLE_TECHNICAL_KEY";
}

function compareRanked(left: RankedCandidate, right: RankedCandidate): number {
  switch (rankingCriterion(left, right)) {
    case "STIMULUS_ADEQUACY": return left.adequacy === "PREFERRED" ? -1 : 1;
    case "COMPARABLE_CONTINUITY": return left.continuityEvidenceRef ? -1 : 1;
    case "STABLE_TECHNICAL_KEY": return compareKeys(selectionCandidateKey(left.candidate), selectionCandidateKey(right.candidate));
  }
}

function assessPriority(
  candidate: CandidateKey,
  policy: SelectionPolicy,
  continuity?: Continuity,
): { ranked?: RankedCandidate; finding?: CandidateFinding } {
  const key = selectionCandidateKey(candidate);
  const matches = policy.priorities.filter((entry) => selectionCandidateKey(entry) === key);
  const [priority] = matches;
  if (!priority) return { finding: { candidate, code: "PRIORITY_MISSING" } };
  if (matches.length > 1) return { finding: { candidate, code: "PRIORITY_AMBIGUOUS" } };
  if (!priority.evidenceRef?.trim()) return { finding: { candidate, code: "PRIORITY_EVIDENCE_MISSING" } };
  if (priority.adequacy === "UNSUITABLE") return { finding: { candidate, code: "STIMULUS_UNSUITABLE" } };
  if (priority.role === "SPECIALIST" && priority.specializationId !== policy.requestedSpecializationId) {
    return { finding: { candidate, code: "SPECIALIZATION_NOT_REQUESTED" } };
  }

  const ranked = { candidate, adequacy: priority.adequacy, priorityEvidenceRef: priority.evidenceRef };
  if (!continuity || selectionCandidateKey(continuity) !== key || continuity.comparability === "INCOMPATIBLE") return { ranked };
  if (continuity.comparability === "CONFIRMED" && continuity.evidenceRef?.trim()) {
    return { ranked: { ...ranked, continuityEvidenceRef: continuity.evidenceRef } };
  }
  return { ranked, finding: { candidate, code: "CONTINUITY_UNVERIFIED" } };
}

export function rankExerciseCandidates(input: ExerciseSelectionInput): SelectionResult {
  const { snapshot, evaluatedAt, validUntil } = input.validity;
  const { scope, policy, equipmentRevision, evidenceRevision, exclusionsRevision, catalogRevision } = snapshot;
  const { needId, objectiveId, stimulusId, levelId, contextRef } = scope;
  const resultScope = { needId, objectiveId, stimulusId, levelId, contextRef };
  const resultPolicy = { id: policy.id, version: policy.version };
  const freshness = checkSelectionFreshness(input.validity, input.currentSnapshot, input.at);
  const eligibleCandidates: CandidateKey[] = [];
  const ranking: RankedCandidate[] = [];
  const findings: CandidateFinding[] = [];
  const base = {
    scope: resultScope,
    policy: resultPolicy,
    validity: {
      snapshot: { scope: resultScope, policy: resultPolicy, equipmentRevision, evidenceRevision, exclusionsRevision, catalogRevision },
      evaluatedAt,
      validUntil,
    },
    freshness,
    coverage: input.coverage && samePolicy(input.coverage.policy, policy)
      && input.coverage.needs.some((need) => need.needId === needId && need.reason !== "CONTEXT_NOT_REQUESTED")
      ? input.coverage.status : "COVERAGE_NOT_CONFIRMED" as const,
    ordering: "ADEQUACY_THEN_CONTINUITY_V1" as const,
    criteria: ["STIMULUS_ADEQUACY", "COMPARABLE_CONTINUITY", "STABLE_TECHNICAL_KEY"] as const,
    eligibleCandidates,
    ranking,
    preferences: [],
    findings,
  };
  if (!freshness.current) return { ...base, status: "CONTEXT_STALE", coverage: "COVERAGE_NOT_CONFIRMED" };
  if (!samePolicy(input.policy, policy) || !sameSelectionScope(input.policy.scope, scope)
    || input.policy.ordering !== base.ordering) {
    return { ...base, status: "POLICY_OUT_OF_SCOPE", coverage: "COVERAGE_NOT_CONFIRMED" };
  }

  const assessmentsByKey = new Map<string, EligibilityResult[]>();
  for (const assessment of input.assessments) {
    if (assessment.needId !== scope.needId || !samePolicy(assessment.policy, policy)) continue;
    const key = selectionCandidateKey(assessment);
    const group = assessmentsByKey.get(key);
    if (group) group.push(assessment);
    else assessmentsByKey.set(key, [assessment]);
  }

  for (const [, group] of [...assessmentsByKey].sort(([left], [right]) => compareKeys(left, right))) {
    const candidate = copyCandidate(group[0]);
    if (!group.every((entry) => entry.eligible && entry.reasons.length === 0)) {
      const mayBecomeEligible = group.every((entry) => entry.reasons.length > 0
        && entry.reasons.every((reason) => reason.code === "REQUIRED_UNKNOWN"));
      findings.push({ candidate, code: mayBecomeEligible ? "ELIGIBILITY_UNCONFIRMED" : "NOT_ELIGIBLE" });
      continue;
    }
    eligibleCandidates.push(candidate);
    const result = assessPriority(candidate, input.policy, input.continuity);
    if (result.ranked) ranking.push(result.ranked);
    if (result.finding) findings.push(result.finding);
  }

  ranking.sort(compareRanked);
  const preferences = ranking.slice(1).map((right, index) => {
    const left = ranking[index];
    return { preferred: left.candidate, over: right.candidate, criterion: rankingCriterion(left, right) };
  });
  const pending = findings.some(({ code }) => code === "ELIGIBILITY_UNCONFIRMED" || code === "PRIORITY_MISSING"
    || code === "PRIORITY_AMBIGUOUS" || code === "PRIORITY_EVIDENCE_MISSING" || code === "CONTINUITY_UNVERIFIED");
  const status = pending ? "PRIORITY_INCOMPLETE" : ranking.length ? "ORDERED" : "NO_SUITABLE_CANDIDATE";
  return { ...base, status, preferences };
}
