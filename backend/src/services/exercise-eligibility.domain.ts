type VersionedKey = Readonly<{ id: string; version: string }>;

type Candidate = Readonly<{
  identity: VersionedKey;
  configuration: VersionedKey;
  needId: string;
}>;

// An opaque snapshot reference binds evidence to the exact athlete/session context.
type Scope = Candidate & Readonly<{
  contextRef: string;
  policy: VersionedKey;
}>;

type EvidenceSource =
  | "user_declaration"
  | "context_check"
  | "accredited_assessment"
  | "catalog_review"
  | "recording_contract";

type Requirement = Readonly<{
  kind: "declarable" | "contextual" | "competence";
  required: boolean;
  allowedSources: readonly EvidenceSource[];
  requiresExpiry?: boolean;
  exemption?: Readonly<{ needId: string; contextRef: string; justificationCode: string }>;
}>;

type Evidence = Readonly<{
  ref: string;
  requirementId: string;
  scope: Scope;
  source: EvidenceSource;
  outcome: "confirmed" | "incompatible";
  validFrom?: number;
  expiresAt?: number;
}>;

export type EligibilityInput = Candidate & Readonly<{
  contextRef: string;
  policy: VersionedKey & Readonly<{ requirements: Readonly<Record<string, Requirement>> }>;
  notApplicableRequirementIds?: readonly string[];
  approval?: Readonly<{ scope: Scope; status: "approved" | "revoked" }>;
  evidence: readonly Evidence[];
  excludedIdentityIds: readonly string[];
  evaluatedAt?: number; // Epoch milliseconds, supplied by the caller.
}>;

type EligibilityReason =
  | { code: "PREVENTIVE_EXCLUSION" | "VALIDATION_MISSING_OR_OUT_OF_SCOPE" | "VALIDATION_REVOKED" }
  | { code: "NOT_APPLICABLE_UNJUSTIFIED" | "REQUIRED_INCOMPATIBLE"; requirementId: string }
  | {
    code: "REQUIRED_UNKNOWN";
    requirementId: string;
    cause: "MISSING" | "NO_ADMISSIBLE_EVIDENCE" | "CONTRADICTORY";
  };

export type EligibilityResult = Candidate & Readonly<{
  eligible: boolean;
  policy: VersionedKey;
  reasons: readonly EligibilityReason[];
  evidenceRefs: readonly string[];
}>;

function sameVersion(left: VersionedKey, right: VersionedKey): boolean {
  return left.id === right.id && left.version === right.version;
}

function sameScope(left: Scope, right: Scope): boolean {
  return sameVersion(left.identity, right.identity)
    && sameVersion(left.configuration, right.configuration)
    && sameVersion(left.policy, right.policy)
    && left.needId === right.needId
    && left.contextRef === right.contextRef;
}

function isCurrent(evidence: Evidence, requirement: Requirement, at: number | undefined): boolean {
  const { validFrom, expiresAt } = evidence;
  if (requirement.requiresExpiry && expiresAt === undefined) return false;
  if (validFrom === undefined && expiresAt === undefined) return true;
  if (at === undefined || !Number.isSafeInteger(at)) return false;

  return (validFrom === undefined || (Number.isSafeInteger(validFrom) && validFrom <= at))
    && (expiresAt === undefined || (Number.isSafeInteger(expiresAt) && expiresAt > at));
}

function assessRequirement(
  requirementId: string,
  requirement: Requirement,
  input: EligibilityInput,
  scope: Scope,
  evidenceRefs: Set<string>,
): EligibilityReason | undefined {
  const { exemption } = requirement;
  if (input.notApplicableRequirementIds?.includes(requirementId)) {
    if (exemption?.justificationCode.trim()
      && exemption.needId === scope.needId
      && exemption.contextRef === scope.contextRef) return;

    return { code: "NOT_APPLICABLE_UNJUSTIFIED", requirementId };
  }

  if (!requirement.required) return;
  const submitted = input.evidence.filter((entry) => entry.requirementId === requirementId);
  const admitted = submitted.filter((entry) =>
    sameScope(entry.scope, scope)
    && requirement.allowedSources.includes(entry.source)
    && (requirement.kind !== "competence" || entry.source === "accredited_assessment")
    && isCurrent(entry, requirement, input.evaluatedAt),
  );
  const outcomes = new Set(admitted.map((entry) => entry.outcome));
  for (const entry of admitted) evidenceRefs.add(entry.ref);

  if (outcomes.size > 1) return { code: "REQUIRED_UNKNOWN", requirementId, cause: "CONTRADICTORY" };
  if (outcomes.has("confirmed")) return;
  if (outcomes.has("incompatible")) return { code: "REQUIRED_INCOMPATIBLE", requirementId };

  const cause = submitted.length ? "NO_ADMISSIBLE_EVIDENCE" : "MISSING";
  return { code: "REQUIRED_UNKNOWN", requirementId, cause };
}

export function evaluateExerciseEligibility(input: EligibilityInput): EligibilityResult {
  const { identity, configuration, needId, contextRef, policy, approval, excludedIdentityIds } = input;
  const scope: Scope = { identity, configuration, needId, contextRef, policy };
  const reasons: EligibilityReason[] = [];
  const evidenceRefs = new Set<string>();

  if (excludedIdentityIds.includes(identity.id)) reasons.push({ code: "PREVENTIVE_EXCLUSION" });
  const approvalInScope = approval && sameScope(approval.scope, scope);
  if (approvalInScope && approval.status === "revoked") {
    reasons.push({ code: "VALIDATION_REVOKED" });
  } else if (!approvalInScope || approval.status !== "approved") {
    reasons.push({ code: "VALIDATION_MISSING_OR_OUT_OF_SCOPE" });
  }

  const requirementIds = new Set([
    ...Object.keys(policy.requirements),
    ...(input.notApplicableRequirementIds ?? []),
  ]);
  for (const requirementId of [...requirementIds].sort()) {
    const reason: EligibilityReason | undefined = Object.hasOwn(policy.requirements, requirementId)
      ? assessRequirement(requirementId, policy.requirements[requirementId], input, scope, evidenceRefs)
      : { code: "NOT_APPLICABLE_UNJUSTIFIED", requirementId };
    if (reason) reasons.push(reason);
  }

  return {
    eligible: reasons.length === 0,
    identity: { id: identity.id, version: identity.version },
    configuration: { id: configuration.id, version: configuration.version },
    needId,
    policy: { id: policy.id, version: policy.version },
    reasons,
    evidenceRefs: [...evidenceRefs].sort(),
  };
}
