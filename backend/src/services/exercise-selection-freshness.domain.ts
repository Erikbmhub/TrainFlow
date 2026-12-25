import type { EligibilityResult } from "./exercise-eligibility.domain.ts";

type VersionedKey = EligibilityResult["policy"];

export type EvaluationContext = Readonly<{
  objectiveId: string;
  levelId: string;
  contextRef: string;
}>;

export type SelectionScope = EvaluationContext & Readonly<{
  needId: string;
  stimulusId: string;
}>;

type FreshnessScope = EvaluationContext & Partial<Pick<SelectionScope, "needId" | "stimulusId">>;

export type SelectionSnapshot<Scope extends FreshnessScope = SelectionScope> = Readonly<{
  scope: Scope;
  policy: VersionedKey;
  equipmentRevision: string;
  evidenceRevision: string;
  exclusionsRevision: string;
  catalogRevision: string;
}>;

export type SelectionValidity<Scope extends FreshnessScope = SelectionScope> = Readonly<{
  snapshot: SelectionSnapshot<Scope>;
  evaluatedAt: number;
  validUntil: number;
}>;

export function sameSelectionScope(left: FreshnessScope, right: FreshnessScope): boolean {
  return left.needId === right.needId
    && left.objectiveId === right.objectiveId
    && left.stimulusId === right.stimulusId
    && left.levelId === right.levelId
    && left.contextRef === right.contextRef;
}

const revisionChecks = {
  equipmentRevision: "EQUIPMENT_OR_CONFIGURATION_CHANGED",
  evidenceRevision: "EVIDENCE_CHANGED",
  exclusionsRevision: "EXCLUSIONS_CHANGED",
  catalogRevision: "CATALOG_CHANGED",
} as const;

type FreshnessFinding = typeof revisionChecks[keyof typeof revisionChecks]
  | "CONTEXT_OR_REQUEST_CHANGED" | "POLICY_CHANGED" | "REVISION_UNCONFIRMED"
  | "INVALID_VALIDITY_WINDOW" | "EVALUATION_EXPIRED";

export function checkSelectionFreshness(
  validity: SelectionValidity<FreshnessScope>,
  current: SelectionSnapshot<FreshnessScope>,
  at: number,
): Readonly<{ current: boolean; findings: readonly FreshnessFinding[] }> {
  const { snapshot, evaluatedAt, validUntil } = validity;
  const findings: FreshnessFinding[] = [];

  if (!sameSelectionScope(snapshot.scope, current.scope)) findings.push("CONTEXT_OR_REQUEST_CHANGED");
  if (snapshot.policy.id !== current.policy.id || snapshot.policy.version !== current.policy.version) {
    findings.push("POLICY_CHANGED");
  }
  const revisionFields = Object.keys(revisionChecks) as (keyof typeof revisionChecks)[];
  if (revisionFields.some((field) => !snapshot[field].trim() || !current[field].trim())) {
    findings.push("REVISION_UNCONFIRMED");
  }
  for (const field of revisionFields) {
    if (snapshot[field] !== current[field]) findings.push(revisionChecks[field]);
  }
  if (!Number.isSafeInteger(at) || !Number.isSafeInteger(evaluatedAt) || !Number.isSafeInteger(validUntil)
    || evaluatedAt >= validUntil || at < evaluatedAt) {
    findings.push("INVALID_VALIDITY_WINDOW");
  } else if (at >= validUntil) {
    findings.push("EVALUATION_EXPIRED");
  }

  return { current: findings.length === 0, findings };
}
