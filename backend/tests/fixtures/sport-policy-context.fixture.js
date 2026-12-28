import assert from "node:assert/strict";
import { resolveSportPolicy } from "../../src/services/sport-policy-resolution.domain.ts";
import { matrix, registry } from "./catalog-v2-documentary.fixture.js";

export const request = {
  objective: "cuerpo_griego", level: "intermediate", phase: "habitual", sessions: 4, minutes: 90, profile: { kind: "neutral" },
};

export function resolved(overrides = {}) {
  const result = resolveSportPolicy({ ...request, ...overrides }, matrix);
  assert.equal(result.status, "POLICY_RESOLVED");
  return result;
}

export function contextFor(policy) {
  const snapshot = {
    snapshotRef: "synthetic:snapshot",
    scope: { contextRef: "synthetic:gym", objectiveId: policy.prescription.objective, levelId: policy.documentaryNeeds.level },
    policy: { ...policy.prescription.key },
    equipmentRevision: "equipment:1", evidenceRevision: "evidence:1", exclusionsRevision: "exclusions:1",
    catalogRevision: "catalog:1", configurationsRevision: "configurations:1",
  };
  return {
    validity: { snapshot, evaluatedAt: 10, validUntil: 100 },
    current: structuredClone(snapshot),
    at: 20,
    facts: {
      snapshotRef: snapshot.snapshotRef,
      scope: "SYNTHETIC_ONLY",
      identityVersions: Object.fromEntries(registry.proposals.map(({ identityId }) => [identityId, "identity:1"])),
      equipment: [...new Set(registry.proposals.flatMap(({ equipment }) => equipment))],
      excludedIdentityIds: [],
      evidence: [],
    },
  };
}

export function evidenceFor(policy, context, needId, configurationId, dose) {
  const slot = policy.slots.find(({ id }) => id === needId);
  const proposal = registry.proposals.find(({ configuration }) => configuration.id === configurationId);
  const candidate = {
    identity: { id: proposal.identityId, version: context.facts.identityVersions[proposal.identityId] },
    configuration: { ...proposal.configuration },
  };
  const scope = {
    ...context.validity.snapshot.scope, policy: { ...policy.prescription.key }, needId, stimulusId: slot.stimulusId,
  };
  const eligibilityScope = { ...scope, ...candidate };
  return {
    candidate, scope, family: { id: `synthetic:${configurationId}`, evidenceRef: "family:synthetic" },
    approval: { scope: eligibilityScope, status: "approved" },
    evidence: proposal.requiredVerification.map((source) => ({
      source, requirementId: source, scope: eligibilityScope, ref: `synthetic:${source}`, outcome: "confirmed",
    })),
    priority: { role: "GENERAL", adequacy: "SUITABLE", evidenceRef: "synthetic:adequacy" },
    doses: dose ? [{ ...dose, hypothesisVersion: policy.quantitativeVersion }] : [],
  };
}
