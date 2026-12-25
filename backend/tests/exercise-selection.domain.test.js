import test from "node:test";
import assert from "node:assert/strict";

import { evaluateExerciseEligibility } from "../src/services/exercise-eligibility.domain.ts";
import { evaluateStructuralCoverage } from "../src/services/exercise-coverage.domain.ts";
import { rankExerciseCandidates } from "../src/services/exercise-selection.domain.ts";
import { checkSelectionFreshness } from "../src/services/exercise-selection-freshness.domain.ts";

const policyKey = { id: "fixture-policy", version: "1" };
const scope = {
  needId: "fixture-need", objectiveId: "strength", stimulusId: "fixture-stimulus",
  levelId: "fixture-level", contextRef: "fixture-context",
};

function candidate(id, version = "1") {
  return {
    identity: { id, version: "1" },
    configuration: { id: "fixture-configuration", version },
  };
}

function fixture({ request = scope, key = policyKey } = {}) {
  const snapshot = {
    scope: { ...request },
    policy: { ...key },
    equipmentRevision: "equipment-1",
    evidenceRevision: "evidence-1",
    exclusionsRevision: "exclusions-1",
    catalogRevision: "catalog-1",
  };
  return {
    validity: { snapshot, evaluatedAt: 100, validUntil: 200 },
    currentSnapshot: structuredClone(snapshot),
    at: 100,
    policy: { ...key, ordering: "ADEQUACY_THEN_CONTINUITY_V1", scope: { ...request }, priorities: [] },
    assessments: [],
  };
}

function assess(input, member, { excluded = false, missing = false, mismatches = {} } = {}) {
  const selection = input.validity.snapshot;
  const scope = {
    ...member,
    policy: selection.policy,
    needId: selection.scope.needId,
    contextRef: selection.scope.contextRef,
    ...mismatches,
  };
  return evaluateExerciseEligibility({
    ...scope,
    policy: {
      ...scope.policy,
      requirements: { setup: { kind: "contextual", required: true, allowedSources: ["context_check"] } },
    },
    approval: { scope, status: "approved" },
    evidence: missing ? [] : [
      { scope, requirementId: "setup", ref: "fixture-check", source: "context_check", outcome: "confirmed" },
    ],
    excludedIdentityIds: excluded ? [member.identity.id] : [],
  });
}

function priority(member, overrides = {}) {
  return { ...member, adequacy: "SUITABLE", role: "GENERAL", evidenceRef: "fixture-priority", ...overrides };
}

const rankedIds = (result) => result.ranking.map(({ candidate }) => candidate.identity.id);
const codes = (result) => result.findings.map(({ code }) => code);

test("PS-01: no elegibles, necesidad ajena y otra versión no entran en el orden", () => {
  const input = fixture();
  const excluded = candidate("fixture-excluded");
  const wrongNeed = candidate("fixture-other-need");
  const wrongPolicy = candidate("fixture-other-policy");
  const eligible = candidate("fixture-eligible");
  input.assessments = [
    assess(input, excluded, { excluded: true }),
    assess(input, wrongNeed, { mismatches: { needId: "other-need" } }),
    assess(input, wrongPolicy, { mismatches: { policy: { ...policyKey, version: "0" } } }),
    assess(input, eligible),
  ];
  input.policy.priorities = [excluded, wrongNeed, wrongPolicy, eligible].map((member) => priority(member));
  const result = rankExerciseCandidates(input);
  assert.equal(result.status, "ORDERED");
  assert.equal(result.ordering, "ADEQUACY_THEN_CONTINUITY_V1");
  assert.deepEqual(result.eligibleCandidates, [eligible]);
  assert.deepEqual(rankedIds(result), ["fixture-eligible"]);
  assert.deepEqual(codes(result), ["NOT_ELIGIBLE"]);
});

test("PS-02: mayor adecuación prevalece aunque la otra referencia tenga continuidad", () => {
  const input = fixture();
  const reference = candidate("fixture-A");
  const preferred = candidate("fixture-B");
  input.assessments = [reference, preferred].map((member) => assess(input, member));
  input.policy.priorities = [priority(reference), priority(preferred, { adequacy: "PREFERRED" })];
  input.continuity = { ...reference, comparability: "CONFIRMED", evidenceRef: "fixture-comparison" };
  const result = rankExerciseCandidates(input);
  assert.deepEqual(rankedIds(result), ["fixture-B", "fixture-A"]);
  assert.deepEqual(result.preferences, [{ preferred, over: reference, criterion: "STIMULUS_ADEQUACY" }]);
});

test("PS-03: prioridad contextual distinta por objetivo, estímulo, nivel o contexto; no se transfiere", () => {
  const a = candidate("fixture-A");
  const b = candidate("fixture-B");
  const strength = fixture();
  strength.assessments = [a, b].map((member) => assess(strength, member));
  strength.policy.priorities = [priority(a, { adequacy: "PREFERRED" }), priority(b)];
  assert.deepEqual(rankedIds(rankExerciseCandidates(strength)), ["fixture-A", "fixture-B"]);
  for (const overrides of [
    { objectiveId: "cuerpo_griego" },
    { stimulusId: "different-stimulus" },
    { levelId: "different-level" },
    { contextRef: "different-context" },
  ]) {
    const contextual = fixture({ request: { ...scope, ...overrides } });
    contextual.assessments = [a, b].map((member) => assess(contextual, member));
    contextual.policy.priorities = [priority(a), priority(b, { adequacy: "PREFERRED" })];
    assert.deepEqual(rankedIds(rankExerciseCandidates(contextual)), ["fixture-B", "fixture-A"]);
    assert.equal(rankExerciseCandidates({ ...contextual, policy: strength.policy }).status, "POLICY_OUT_OF_SCOPE");
  }
  assert.equal(rankExerciseCandidates({ ...strength, policy: { ...strength.policy, ordering: "OLD_ORDERING" } }).status,
    "POLICY_OUT_OF_SCOPE");
});

test("PS-04 / PO-01: continuidad comparable desempata y la repetición no resta prioridad", () => {
  const input = fixture();
  const alternative = candidate("fixture-A");
  const repeated = candidate("fixture-B");
  input.assessments = [
    assess(input, alternative),
    { ...assess(input, repeated), repeatedSessions: 100 },
  ];
  input.policy.priorities = [priority(alternative), priority(repeated)];
  input.continuity = { ...repeated, comparability: "CONFIRMED", evidenceRef: "fixture-comparison" };
  const result = rankExerciseCandidates(input);
  assert.equal(result.status, "ORDERED");
  assert.deepEqual(rankedIds(result), ["fixture-B", "fixture-A"]);
  assert.deepEqual(result.preferences, [
    { preferred: repeated, over: alternative, criterion: "COMPARABLE_CONTINUITY" },
  ]);
  assert.equal(result.ranking[0].continuityEvidenceRef, "fixture-comparison");
  input.assessments[1] = assess(input, repeated);
  assert.deepEqual(rankExerciseCandidates(input), result);
});

test("PS-05 / PO-03: no se incluye un especialista por novedad sino por necesidad aprobada", () => {
  const input = fixture();
  const specialist = candidate("fixture-specialist");
  const reference = candidate("fixture-reference");
  input.assessments = [specialist, reference].map((member) => assess(input, member));
  input.policy.priorities = [
    priority(specialist, { adequacy: "PREFERRED", role: "SPECIALIST", specializationId: "fixture-specialization" }),
    priority(reference),
  ];
  const result = rankExerciseCandidates(input);
  assert.deepEqual(rankedIds(result), ["fixture-reference"]);
  assert.deepEqual(codes(result), ["SPECIALIZATION_NOT_REQUESTED"]);
  input.policy.requestedSpecializationId = "fixture-specialization";
  assert.deepEqual(rankedIds(rankExerciseCandidates(input)), ["fixture-specialist", "fixture-reference"]);
});

test("PS-06: el empate se resuelve por clave técnica y no implica superioridad deportiva", () => {
  const input = fixture();
  const later = candidate("fixture-tie", "2");
  const earlier = candidate("fixture-tie", "1");
  input.assessments = [later, earlier].map((member) => assess(input, member));
  input.policy.priorities = [priority(later), priority(earlier)];
  const result = rankExerciseCandidates(input);
  assert.deepEqual(result.preferences, [{ preferred: earlier, over: later, criterion: "STABLE_TECHNICAL_KEY" }]);
  assert.equal(result.ranking[0].adequacy, result.ranking[1].adequacy);
});

test("PS-07: una evaluación elegible no basta cuando la política o su evidencia son insuficientes", () => {
  const input = fixture();
  const missing = candidate("fixture-A", "2");
  const undocumented = candidate("fixture-B");
  const ambiguous = candidate("fixture-C");
  const supported = candidate("fixture-D");
  input.assessments = [missing, undocumented, ambiguous, supported].map((member) => assess(input, member));
  input.policy.priorities = [
    priority(candidate("fixture-A", "1")), // Another configuration is not equivalent.
    priority(undocumented, { evidenceRef: " " }),
    priority(ambiguous),
    priority(ambiguous, { adequacy: "PREFERRED" }),
    priority(supported),
  ];
  const result = rankExerciseCandidates(input);
  assert.equal(result.status, "PRIORITY_INCOMPLETE");
  assert.equal(result.eligibleCandidates.length, 4);
  assert.deepEqual(rankedIds(result), ["fixture-D"]);
  assert.deepEqual(codes(result), ["PRIORITY_MISSING", "PRIORITY_EVIDENCE_MISSING", "PRIORITY_AMBIGUOUS"]);
});

test("PS-08: evidencia de elegibilidad pendiente o continuidad no acreditada no inventa preferencia", () => {
  const input = fixture();
  const a = candidate("fixture-A");
  const b = candidate("fixture-B");
  const c = candidate("fixture-C");
  input.assessments = [assess(input, a), assess(input, b), assess(input, c, { missing: true })];
  input.policy.priorities = [a, b, c].map((member) => priority(member));
  input.continuity = { ...b, comparability: "CONFIRMED" };
  const result = rankExerciseCandidates(input);
  assert.equal(result.status, "PRIORITY_INCOMPLETE");
  assert.deepEqual(rankedIds(result), ["fixture-A", "fixture-B"]);
  assert.equal(result.preferences[0].criterion, "STABLE_TECHNICAL_KEY");
  assert.deepEqual(codes(result), ["CONTINUITY_UNVERIFIED", "ELIGIBILITY_UNCONFIRMED"]);
});

test("PS-09: cada cambio relevante invalida el orden original y su reutilización", () => {
  const input = fixture();
  const member = candidate("fixture-A");
  input.assessments = [assess(input, member)];
  input.policy.priorities = [priority(member)];
  const result = rankExerciseCandidates(input);
  assert.equal(result.status, "ORDERED");

  for (const [changes, finding] of [
    [{ scope: { ...scope, contextRef: "updated-athlete" } }, "CONTEXT_OR_REQUEST_CHANGED"],
    [{ equipmentRevision: "equipment-2" }, "EQUIPMENT_OR_CONFIGURATION_CHANGED"],
    [{ evidenceRevision: "evidence-2" }, "EVIDENCE_CHANGED"],
    [{ exclusionsRevision: "exclusions-2" }, "EXCLUSIONS_CHANGED"],
    [{ catalogRevision: "catalog-2" }, "CATALOG_CHANGED"],
    [{ policy: { ...policyKey, version: "2" } }, "POLICY_CHANGED"],
  ]) {
    const currentSnapshot = { ...input.currentSnapshot, ...changes };
    const stale = rankExerciseCandidates({ ...input, currentSnapshot });
    assert.equal(stale.status, "CONTEXT_STALE");
    assert.deepEqual(stale.ranking, []);
    assert.deepEqual(checkSelectionFreshness(result.validity, currentSnapshot, input.at),
      { current: false, findings: [finding] });
  }
});

test("PS-10: horizonte exclusivo, sin reloj implícito ni revisiones desconocidas", () => {
  const { validity, currentSnapshot } = fixture();
  assert.deepEqual(checkSelectionFreshness(validity, currentSnapshot, 199), { current: true, findings: [] });
  assert.deepEqual(checkSelectionFreshness(validity, currentSnapshot, 200),
    { current: false, findings: ["EVALUATION_EXPIRED"] });
  for (const time of [99, NaN, undefined]) {
    assert.deepEqual(checkSelectionFreshness(validity, currentSnapshot, time),
      { current: false, findings: ["INVALID_VALIDITY_WINDOW"] });
  }
  const incomplete = { ...currentSnapshot, equipmentRevision: "" };
  assert.deepEqual(checkSelectionFreshness({ ...validity, snapshot: incomplete }, incomplete, 101),
    { current: false, findings: ["REVISION_UNCONFIRMED"] });
});

test("PS-11: permutar entradas y repetir dictámenes no altera el resultado", () => {
  const input = fixture();
  const a = candidate("fixture-A");
  const b = candidate("fixture-B");
  const c = candidate("fixture-C");
  input.assessments = [assess(input, a), assess(input, b), assess(input, b), assess(input, c, { excluded: true })];
  input.policy.priorities = [priority(a), priority(b)];
  const original = structuredClone(input);
  const result = rankExerciseCandidates(input);
  assert.deepEqual(input, original);
  assert.deepEqual(rankedIds(result), ["fixture-A", "fixture-B"]);
  input.assessments.reverse();
  input.policy.priorities.reverse();
  assert.deepEqual(rankExerciseCandidates(input), result);
  input.validity.snapshot.equipmentRevision = "changed";
  assert.equal(result.validity.snapshot.equipmentRevision, "equipment-1");
});

test("PS-12: puede no haber candidato adecuado aun con elegibilidad positiva", () => {
  const input = fixture();
  assert.equal(rankExerciseCandidates(input).status, "NO_SUITABLE_CANDIDATE");
  const member = candidate("fixture-A");
  input.assessments = [assess(input, member)];
  input.policy.priorities = [priority(member, { adequacy: "UNSUITABLE" })];
  const result = rankExerciseCandidates(input);
  assert.equal(result.status, "NO_SUITABLE_CANDIDATE");
  assert.deepEqual(result.eligibleCandidates, [member]);
  assert.deepEqual(result.ranking, []);
  assert.deepEqual(codes(result), ["STIMULUS_UNSUITABLE"]);
});

test("PS-13: ordenar una necesidad no resuelve los faltantes de cobertura", () => {
  const input = fixture();
  const member = candidate("fixture-A");
  input.assessments = [assess(input, member)];
  input.policy.priorities = [priority(member)];
  input.coverage = evaluateStructuralCoverage({
    policy: {
      ...policyKey,
      needs: { [scope.needId]: { kind: "required" }, absent: { kind: "required" } },
      cycleCheckIds: [],
    },
    assessments: input.assessments,
    requestedContextIds: [],
  });
  const result = rankExerciseCandidates(input);
  assert.equal(result.coverage, "CONTEXT_UNSUPPORTED");
  assert.deepEqual(rankedIds(result), ["fixture-A"]);
  assert.equal(Object.hasOwn(result, "plan"), false);
});

test("PS-14: dictámenes contradictorios del mismo candidato no rescatan una exclusión", () => {
  const input = fixture();
  const member = candidate("fixture-A");
  input.assessments = [assess(input, member), assess(input, member, { excluded: true })];
  input.policy.priorities = [priority(member)];
  const result = rankExerciseCandidates(input);
  assert.deepEqual(result.ranking, []);
  assert.deepEqual(result.eligibleCandidates, []);
  assert.deepEqual(codes(result), ["NOT_ELIGIBLE"]);
});
