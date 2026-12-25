import { evaluateExerciseEligibility, type EligibilityInput } from "./exercise-eligibility.domain.ts";
import { evaluateStructuralCoverage } from "./exercise-coverage.domain.ts";
import { evaluateCycleFeasibility, type CycleFeasibilityInput } from "./cycle-feasibility.domain.ts";
import {
  rankExerciseCandidates, selectionCandidateKey, type ExerciseSelectionInput,
} from "./exercise-selection.domain.ts";
import {
  checkSelectionFreshness,
  sameSelectionScope,
  type EvaluationContext,
  type SelectionSnapshot,
  type SelectionValidity,
} from "./exercise-selection-freshness.domain.ts";

type PlanningRevision = SelectionSnapshot<EvaluationContext> & Readonly<{
  snapshotRef: string;
  configurationsRevision: string;
}>;

type PlanningValidity = SelectionValidity<EvaluationContext> & Readonly<{ snapshot: PlanningRevision }>;
type Bound<T> = Readonly<{ snapshotRef: string; data: T }>;
type CoveragePolicy = Parameters<typeof evaluateStructuralCoverage>[0]["policy"];
type NeedSelection = Omit<ExerciseSelectionInput["policy"], "id" | "version" | "scope">
  & Readonly<{ stimulusId: string }>;
type CandidateFacts = Omit<EligibilityInput, "needId" | "policy" | "contextRef" | "excludedIdentityIds" | "evaluatedAt">
  & Readonly<{ requirements: EligibilityInput["policy"]["requirements"] }>;

export type SportPlanningSnapshot = Readonly<{
  validity: PlanningValidity;
  policy: Bound<CoveragePolicy & Readonly<{
    context: EvaluationContext;
    selectionByNeed: Readonly<Record<string, NeedSelection>>;
  }>>;
  facts: Bound<Readonly<{
    requestedContextIds: readonly string[];
    excludedIdentityIds: readonly string[];
    candidatesByNeed: Readonly<Record<string, readonly CandidateFacts[]>>;
    continuityByNeed?: Readonly<Record<string, NonNullable<ExerciseSelectionInput["continuity"]>>>;
  }>>;
  scenario?: Bound<CycleFeasibilityInput>;
}>;

export function checkPlanningFreshness(validity: PlanningValidity, current: PlanningRevision, at: number) {
  const freshness = checkSelectionFreshness(validity, current, at);
  const { snapshot } = validity;
  const sameSnapshot = snapshot.snapshotRef === current.snapshotRef && Boolean(current.snapshotRef.trim());
  const sameConfigurations = snapshot.configurationsRevision === current.configurationsRevision
    && Boolean(current.configurationsRevision.trim());
  return {
    current: freshness.current && sameSnapshot && sameConfigurations,
    findings: [
      ...freshness.findings,
      ...(!sameSnapshot ? ["SNAPSHOT_CHANGED_OR_UNCONFIRMED"] as const : []),
      ...(!sameConfigurations ? ["CONFIGURATIONS_CHANGED_OR_UNCONFIRMED"] as const : []),
    ],
  };
}

type SnapshotIssue = "POLICY_SNAPSHOT_MISMATCH" | "FACTS_SNAPSHOT_MISMATCH"
  | "SCENARIO_SNAPSHOT_MISMATCH" | "POLICY_OUT_OF_SCOPE" | "DUPLICATE_CANDIDATE_FACTS";
type ReviewBlocker = "COVERAGE_INCOMPLETE" | "COVERAGE_UNSUPPORTED"
  | "FEASIBILITY_PENDING" | "CYCLE_NOT_VIABLE" | "NO_REQUIRED_NEEDS" | "REQUIRED_PRIORITY_UNRESOLVED";

type PlanningResult =
  | Readonly<{ status: "INCOHERENT_SNAPSHOT"; issues: readonly SnapshotIssue[] }>
  | Readonly<{ status: "STALE_SNAPSHOT"; freshness: ReturnType<typeof checkPlanningFreshness> }>
  | Readonly<{
    status: "DIAGNOSTIC_ONLY" | "READY_FOR_PRESCRIPTION_REVIEW";
    validity: PlanningValidity;
    assessments: readonly ReturnType<typeof evaluateExerciseEligibility>[];
    coverage: ReturnType<typeof evaluateStructuralCoverage>;
    feasibility: ReturnType<typeof evaluateCycleFeasibility>;
    needs: readonly Readonly<{
      needId: string;
      required: boolean;
      selection?: ReturnType<typeof rankExerciseCandidates>;
    }>[];
    blockers: readonly ReviewBlocker[];
  }>;

export function evaluateSportPlanning(
  input: SportPlanningSnapshot,
  current: PlanningRevision,
  at: number,
): PlanningResult {
  const { snapshot } = input.validity;
  const policy = input.policy.data;
  const issues: SnapshotIssue[] = [];
  if (input.policy.snapshotRef !== snapshot.snapshotRef) issues.push("POLICY_SNAPSHOT_MISMATCH");
  if (input.facts.snapshotRef !== snapshot.snapshotRef) issues.push("FACTS_SNAPSHOT_MISMATCH");
  if (input.scenario && input.scenario.snapshotRef !== snapshot.snapshotRef) issues.push("SCENARIO_SNAPSHOT_MISMATCH");
  if (policy.id !== snapshot.policy.id || policy.version !== snapshot.policy.version
    || !sameSelectionScope(policy.context, snapshot.scope)) issues.push("POLICY_OUT_OF_SCOPE");
  if (issues.length) return { status: "INCOHERENT_SNAPSHOT", issues };

  const freshness = checkPlanningFreshness(input.validity, current, at);
  if (!freshness.current) return { status: "STALE_SNAPSHOT", freshness };

  const { requestedContextIds, excludedIdentityIds, candidatesByNeed, continuityByNeed } = input.facts.data;
  const assessmentsByNeed = new Map<string, ReturnType<typeof evaluateExerciseEligibility>[]>();
  let validUntil = input.validity.validUntil;
  for (const needId of Object.keys(policy.needs).sort()) {
    const need = policy.needs[needId];
    if (need.kind === "contextual" && !requestedContextIds.includes(need.contextId)) continue;
    const candidates = Object.hasOwn(candidatesByNeed, needId) ? candidatesByNeed[needId] : [];
    const byKey = new Map(candidates.map((candidate) => [selectionCandidateKey(candidate), candidate]));
    if (byKey.size !== candidates.length) return { status: "INCOHERENT_SNAPSHOT", issues: ["DUPLICATE_CANDIDATE_FACTS"] };
    const ordered = [...byKey].sort(([left], [right]) => left < right ? -1 : Number(left > right));
    const results = ordered.map(([, { requirements, ...candidate }]) => {
      // Recompute at the current instant and invalidate the result at the next evidence transition.
      for (const { validFrom, expiresAt } of candidate.evidence) {
        for (const boundary of [validFrom, expiresAt]) {
          if (boundary !== undefined && Number.isSafeInteger(boundary) && boundary > at) {
            validUntil = Math.min(validUntil, boundary);
          }
        }
      }
      return evaluateExerciseEligibility({
        ...candidate, needId, contextRef: snapshot.scope.contextRef, evaluatedAt: at, excludedIdentityIds,
        policy: { ...snapshot.policy, requirements },
      });
    });
    assessmentsByNeed.set(needId, results);
  }

  const assessments = [...assessmentsByNeed.values()].flat();
  const coverage = evaluateStructuralCoverage({ policy, requestedContextIds, assessments });
  const feasibility = evaluateCycleFeasibility(coverage, input.scenario?.data ?? {});
  const validity = {
    snapshot: { ...snapshot, policy: { ...snapshot.policy }, scope: { ...snapshot.scope } },
    evaluatedAt: at,
    validUntil,
  };

  const needs = coverage.needs.map(({ needId, required, reason }) => {
    if (reason === "CONTEXT_NOT_REQUESTED" || !Object.hasOwn(policy.selectionByNeed, needId)) return { needId, required };
    const { stimulusId, ...priority } = policy.selectionByNeed[needId];
    const scope = { ...validity.snapshot.scope, needId, stimulusId };
    const selection = rankExerciseCandidates({
      at, coverage, assessments: assessmentsByNeed.get(needId) ?? [],
      validity: { ...validity, snapshot: { ...validity.snapshot, scope } },
      currentSnapshot: { ...current, scope: { ...current.scope, needId, stimulusId } },
      policy: { ...priority, ...snapshot.policy, scope },
      continuity: continuityByNeed && Object.hasOwn(continuityByNeed, needId) ? continuityByNeed[needId] : undefined,
    });
    return { needId, required, selection };
  });

  const blockers: ReviewBlocker[] = [];
  if (coverage.status === "CONTEXT_INCOMPLETE") blockers.push("COVERAGE_INCOMPLETE");
  if (coverage.status === "CONTEXT_UNSUPPORTED") blockers.push("COVERAGE_UNSUPPORTED");
  if (feasibility.status === "FEASIBILITY_PENDING") blockers.push("FEASIBILITY_PENDING");
  if (feasibility.status === "CYCLE_NOT_VIABLE") blockers.push("CYCLE_NOT_VIABLE");
  if (!needs.some((need) => need.required)) blockers.push("NO_REQUIRED_NEEDS");
  if (needs.some((need) => need.required && need.selection?.status !== "ORDERED")) {
    blockers.push("REQUIRED_PRIORITY_UNRESOLVED");
  }

  return {
    status: blockers.length ? "DIAGNOSTIC_ONLY" : "READY_FOR_PRESCRIPTION_REVIEW",
    validity, assessments, coverage, feasibility, needs, blockers,
  };
}
