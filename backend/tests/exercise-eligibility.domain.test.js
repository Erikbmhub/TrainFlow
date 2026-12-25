import test from "node:test";
import assert from "node:assert/strict";

import { evaluateExerciseEligibility } from "../src/services/exercise-eligibility.domain.ts";

const scope = {
  identity: { id: "fixture-A", version: "1" },
  configuration: { id: "fixture-config", version: "2" },
  policy: { id: "fixture-policy", version: "3" },
  needId: "fixture-need",
  contextRef: "fixture-context",
};

function evidence(requirementId, source, overrides = {}) {
  return { ref: `fixture-${requirementId}`, requirementId, source, scope, outcome: "confirmed", ...overrides };
}

function fixture() {
  return {
    ...scope,
    policy: {
      ...scope.policy,
      requirements: {
        equipment: { kind: "declarable", required: true, allowedSources: ["user_declaration"] },
        technique: {
          kind: "competence", required: true, allowedSources: ["accredited_assessment"], requiresExpiry: true,
        },
        newLoadCapture: { kind: "contextual", required: true, allowedSources: ["recording_contract"] },
        impact: { kind: "declarable", required: true, allowedSources: ["user_declaration"] },
        accessory: { kind: "declarable", required: false, allowedSources: ["user_declaration"] },
      },
    },
    evaluatedAt: 20,
    approval: { scope, status: "approved" },
    excludedIdentityIds: [],
    evidence: [
      evidence("equipment", "user_declaration"),
      evidence("technique", "accredited_assessment", { validFrom: 20, expiresAt: 21 }),
      evidence("newLoadCapture", "recording_contract"),
      evidence("impact", "user_declaration"),
    ],
  };
}

function replaceEvidence(input, requirementId, replacement) {
  input.evidence = input.evidence.filter((entry) => entry.requirementId !== requirementId);
  if (replacement) input.evidence.push(replacement);
}

function assertDenied(input, ...reasons) {
  const result = evaluateExerciseEligibility(input);
  assert.equal(result.eligible, false);
  assert.deepEqual(result.reasons, reasons);
  return result;
}

test("EL-01: admite una configuración sintética acreditada y devuelve solo su dictamen", () => {
  const input = fixture();
  input.identity = { ...input.identity, internalMetadata: "no debe salir" };
  input.evidence[0].privateDetail = "no debe salir";
  assert.deepEqual(evaluateExerciseEligibility(input), {
    eligible: true,
    identity: scope.identity,
    configuration: scope.configuration,
    policy: scope.policy,
    needId: scope.needId,
    reasons: [],
    evidenceRefs: ["fixture-equipment", "fixture-impact", "fixture-newLoadCapture", "fixture-technique"],
  });
});

test("EL-02: la exclusión preventiva de identidad prevalece sobre la aprobación", () => {
  const input = fixture();
  input.excludedIdentityIds = [scope.identity.id];
  assertDenied(input, { code: "PREVENTIVE_EXCLUSION" });
});

test("EL-03: una banda no satisface el requisito de polea alta", () => {
  const input = fixture();
  replaceEvidence(input, "equipment", evidence("equipment", "user_declaration", { outcome: "incompatible" }));
  assertDenied(input, { code: "REQUIRED_INCOMPATIBLE", requirementId: "equipment" });
});

test("EL-04: experiencia autodeclarada, familia y selección V1 no acreditan técnica", () => {
  const input = { ...fixture(), level: "expert", automaticV1: true, family: "fixture-family" };
  input.policy.requirements.technique.allowedSources.push("user_declaration");
  replaceEvidence(input, "technique", evidence("technique", "user_declaration", { expiresAt: 21 }));
  assertDenied(input, { code: "REQUIRED_UNKNOWN", requirementId: "technique", cause: "NO_ADMISSIBLE_EVIDENCE" });
});

test("EL-05: captura nueva sin la base explícita requerida, aunque existan kilos V1", () => {
  const input = { ...fixture(), history: [{ weight_kg: 15 }] };
  replaceEvidence(input, "newLoadCapture",
    evidence("newLoadCapture", "recording_contract", { outcome: "incompatible" }));
  assertDenied(input, { code: "REQUIRED_INCOMPATIBLE", requirementId: "newLoadCapture" });
  replaceEvidence(input, "newLoadCapture");
  assertDenied(input, { code: "REQUIRED_UNKNOWN", requirementId: "newLoadCapture", cause: "MISSING" });
});

test("EL-06: verificación contextual vencida en el límite o de otro modelo no acredita ajuste", () => {
  for (const overrides of [
    { expiresAt: 20 },
    { expiresAt: 21, scope: { ...scope, configuration: { ...scope.configuration, version: "1" } } },
    { expiresAt: 21, scope: { ...scope, contextRef: "fixture-old-context" } },
    { expiresAt: 21, scope: { ...scope, policy: { ...scope.policy, version: "2" } } },
  ]) {
    const input = fixture();
    input.policy.requirements.adjustment = { kind: "contextual", required: true, allowedSources: ["context_check"] };
    input.evidence.push(evidence("adjustment", "context_check", overrides));
    const result = assertDenied(input,
      { code: "REQUIRED_UNKNOWN", requirementId: "adjustment", cause: "NO_ADMISSIBLE_EVIDENCE" });
    assert.ok(!result.evidenceRefs.includes("fixture-adjustment"));
  }
});

test("EL-07: una aprobación no se transfiere entre configuraciones, contextos o versiones", () => {
  for (const mismatch of [
    { configuration: { id: "fixture-other-config", version: "2" } },
    { identity: { ...scope.identity, version: "0" } },
    { needId: "fixture-other-need" },
    { contextRef: "fixture-other-context" },
    { policy: { ...scope.policy, version: "2" } },
  ]) {
    const input = fixture();
    input.approval.scope = { ...scope, ...mismatch };
    assertDenied(input, { code: "VALIDATION_MISSING_OR_OUT_OF_SCOPE" });
  }
});

test("EL-08: la restricción declarada de impacto veta una configuración que lo exige", () => {
  const input = fixture();
  replaceEvidence(input, "impact", evidence("impact", "user_declaration", { outcome: "incompatible" }));
  assertDenied(input, { code: "REQUIRED_INCOMPATIBLE", requirementId: "impact" });
});

test("EL-09: la preferencia opcional desconocida no bloquea salvo que la política la exija", () => {
  const input = fixture();
  assert.equal(evaluateExerciseEligibility(input).eligible, true);
  input.policy.requirements.accessory.required = true;
  assertDenied(input, { code: "REQUIRED_UNKNOWN", requirementId: "accessory", cause: "MISSING" });
});

test("EL-10: la captura nueva comparable es elegible con históricos V1 ambiguos", () => {
  const input = { ...fixture(), history: [{ weight_kg: 15 }] };
  assert.deepEqual(evaluateExerciseEligibility(input), evaluateExerciseEligibility(fixture()));
  assert.equal(evaluateExerciseEligibility(input).eligible, true);
});

test("EL-11: la ausencia de evidencia de un requisito obligatorio no lo omite", () => {
  const input = fixture();
  replaceEvidence(input, "equipment");
  assertDenied(input, { code: "REQUIRED_UNKNOWN", requirementId: "equipment", cause: "MISSING" });
});

test("EL-12: no aplicable exige excepción motivada del mismo contexto y necesidad", () => {
  const input = fixture();
  replaceEvidence(input, "equipment");
  input.notApplicableRequirementIds = ["equipment"];
  const reason = { code: "NOT_APPLICABLE_UNJUSTIFIED", requirementId: "equipment" };
  const requirement = input.policy.requirements.equipment;
  assertDenied(input, reason);
  requirement.exemption = { needId: scope.needId, contextRef: scope.contextRef, justificationCode: " " };
  assertDenied(input, reason);
  requirement.exemption.justificationCode = "FIXTURE_NOT_NEEDED";
  requirement.exemption.contextRef = "other-context";
  assertDenied(input, reason);
  requirement.exemption.contextRef = scope.contextRef;
  assert.equal(evaluateExerciseEligibility(input).eligible, true);
  input.notApplicableRequirementIds.push("unknown-requirement");
  assertDenied(input, { code: "NOT_APPLICABLE_UNJUSTIFIED", requirementId: "unknown-requirement" });
});

test("EL-13: una declaración no sustituye el método de captura exigido", () => {
  const input = fixture();
  replaceEvidence(input, "newLoadCapture", evidence("newLoadCapture", "user_declaration"));
  assertDenied(input, { code: "REQUIRED_UNKNOWN", requirementId: "newLoadCapture", cause: "NO_ADMISSIBLE_EVIDENCE" });
});

test("EL-14: la evidencia admisible contradictoria deja el requisito desconocido", () => {
  const input = fixture();
  const contrary = evidence("equipment", "user_declaration",
    { ref: "fixture-contrary", outcome: "incompatible", expiresAt: 20 });
  input.evidence.push(contrary);
  assert.equal(evaluateExerciseEligibility(input).eligible, true);
  contrary.expiresAt = 21;
  const result = assertDenied(input, { code: "REQUIRED_UNKNOWN", requirementId: "equipment", cause: "CONTRADICTORY" });
  assert.ok(result.evidenceRefs.includes("fixture-contrary"));
  assert.ok(result.evidenceRefs.includes("fixture-equipment"));
});

test("EL-15: una aprobación revocada no se rescata con evidencia positiva", () => {
  const input = fixture();
  input.approval.status = "revoked";
  assertDenied(input, { code: "VALIDATION_REVOKED" });
});

test("EL-16: motivos independientes y referencias estables sin mutar ni depender del orden", () => {
  const input = fixture();
  input.approval = undefined;
  input.excludedIdentityIds = ["another-fixture", scope.identity.id];
  input.notApplicableRequirementIds = ["newLoadCapture", "accessory"];
  replaceEvidence(input, "technique");
  const before = structuredClone(input);
  const result = assertDenied(input,
    { code: "PREVENTIVE_EXCLUSION" },
    { code: "VALIDATION_MISSING_OR_OUT_OF_SCOPE" },
    { code: "NOT_APPLICABLE_UNJUSTIFIED", requirementId: "accessory" },
    { code: "NOT_APPLICABLE_UNJUSTIFIED", requirementId: "newLoadCapture" },
    { code: "REQUIRED_UNKNOWN", requirementId: "technique", cause: "MISSING" });
  assert.deepEqual(input, before);
  input.policy.requirements = Object.fromEntries(Object.entries(input.policy.requirements).reverse());
  for (const entries of [input.evidence, input.excludedIdentityIds, input.notApplicableRequirementIds]) entries.reverse();
  assert.deepEqual(evaluateExerciseEligibility(input), result);
});

test("EL-17: sin instante explícito, antes de vigencia o sin caducidad requerida no acredita", () => {
  const expected = { code: "REQUIRED_UNKNOWN", requirementId: "technique", cause: "NO_ADMISSIBLE_EVIDENCE" };
  for (const evaluatedAt of [undefined, 19, NaN]) assertDenied({ ...fixture(), evaluatedAt }, expected);
  const input = fixture();
  replaceEvidence(input, "technique", evidence("technique", "accredited_assessment"));
  assertDenied(input, expected);
});
