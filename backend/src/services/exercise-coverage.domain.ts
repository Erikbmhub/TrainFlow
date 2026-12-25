import type { EligibilityResult } from "./exercise-eligibility.domain.ts";

type CoveragePolicy = EligibilityResult["policy"] & Readonly<{
  needs: Readonly<Record<string,
    { kind: "required" | "complementary" } | { kind: "contextual"; contextId: string }
  >>;
  cycleCheckIds: readonly string[];
}>;

type NeedCoverage = Readonly<{
  needId: string;
  required: boolean;
  reason: "ELIGIBLE_CONTRIBUTION" | "AWAITING_INFORMATION" | "NO_ELIGIBLE_CANDIDATE" | "CONTEXT_NOT_REQUESTED";
}>;

export type StructuralCoverage = Readonly<{
  status: "STRUCTURALLY_SUFFICIENT" | "CONTEXT_INCOMPLETE" | "CONTEXT_UNSUPPORTED";
  policy: EligibilityResult["policy"];
  needs: readonly NeedCoverage[];
  cycleCheckIds: readonly string[];
}>;

export function evaluateStructuralCoverage(input: Readonly<{
  policy: CoveragePolicy;
  requestedContextIds: readonly string[];
  // Produced together for the same context snapshot by the eligibility stage.
  assessments: readonly EligibilityResult[];
}>): StructuralCoverage {
  const { policy } = input;
  const assessments = input.assessments.filter((entry) =>
    entry.policy.id === policy.id && entry.policy.version === policy.version,
  );
  const needs = Object.keys(policy.needs).sort().map((needId): NeedCoverage => {
    const need = policy.needs[needId];
    if (need.kind === "contextual" && !input.requestedContextIds.includes(need.contextId)) {
      return { needId, required: false, reason: "CONTEXT_NOT_REQUESTED" };
    }

    const required = need.kind !== "complementary";
    const contributions = assessments.filter((entry) => entry.needId === needId);
    if (contributions.some((entry) => entry.eligible && entry.reasons.length === 0)) {
      return { needId, required, reason: "ELIGIBLE_CONTRIBUTION" };
    }
    const missingInformation = contributions.some((entry) =>
      !entry.eligible && entry.reasons.length > 0
      && entry.reasons.every((reason) => reason.code === "REQUIRED_UNKNOWN"),
    );
    return {
      needId,
      required,
      reason: missingInformation ? "AWAITING_INFORMATION" : "NO_ELIGIBLE_CANDIDATE",
    };
  });

  let status: StructuralCoverage["status"] = "STRUCTURALLY_SUFFICIENT";
  const requiredNeeds = needs.filter((need) => need.required);
  if (requiredNeeds.some((need) => need.reason === "NO_ELIGIBLE_CANDIDATE")) {
    status = "CONTEXT_UNSUPPORTED";
  } else if (requiredNeeds.some((need) => need.reason === "AWAITING_INFORMATION")) {
    status = "CONTEXT_INCOMPLETE";
  }

  return {
    status,
    policy: { id: policy.id, version: policy.version },
    needs,
    cycleCheckIds: [...new Set(policy.cycleCheckIds)].sort(),
  };
}
