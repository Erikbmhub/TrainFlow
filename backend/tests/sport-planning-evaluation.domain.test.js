import test from "node:test";
import assert from "node:assert/strict";

import { checkPlanningFreshness, evaluateSportPlanning } from "../src/services/sport-planning-evaluation.domain.ts";

function reference(id) {
  return { identity: { id, version: "1" }, configuration: { id: "fixture-setup", version: "1" } };
}

function fixture() {
  const snapshot = {
    snapshotRef: "fixture-snapshot",
    scope: { contextRef: "fixture-athlete", objectiveId: "cuerpo_griego", levelId: "fixture-level" },
    policy: { id: "fixture-policy", version: "1" },
    equipmentRevision: "equipment-1",
    configurationsRevision: "configuration-1",
    evidenceRevision: "evidence-1",
    exclusionsRevision: "exclusions-1",
    catalogRevision: "catalog-1",
  };
  const bind = (data) => ({ snapshotRef: snapshot.snapshotRef, data });
  const pushA = reference("fixture-A");
  const pushB = reference("fixture-B");
  const trunk = reference("fixture-C");
  function candidateFacts(member, needId) {
    const scope = { ...member, needId, contextRef: snapshot.scope.contextRef, policy: snapshot.policy };
    return {
      ...member,
      requirements: { setup: { required: true, kind: "contextual", allowedSources: ["context_check"] } },
      approval: { scope, status: "approved" },
      evidence: [
        { scope, ref: `check-${member.identity.id}`, requirementId: "setup", source: "context_check", outcome: "confirmed" },
      ],
    };
  }
  function selection(stimulusId, members) {
    return {
      stimulusId,
      ordering: "ADEQUACY_THEN_CONTINUITY_V1",
      priorities: members.map((member) => ({
        ...member, adequacy: "SUITABLE", role: "GENERAL", evidenceRef: `priority-${member.identity.id}`,
      })),
    };
  }
  return {
    validity: { snapshot, evaluatedAt: 100, validUntil: 200 },
    policy: bind({
      ...snapshot.policy, context: { ...snapshot.scope },
      needs: { push: { kind: "required" }, trunk: { kind: "required" } },
      cycleCheckIds: ["muscleBalanceAudit"],
      selectionByNeed: { push: selection("fixture-force", [pushB, pushA]), trunk: selection("fixture-control", [trunk]) },
    }),
    facts: bind({
      requestedContextIds: [], excludedIdentityIds: [],
      candidatesByNeed: {
        push: [candidateFacts(pushB, "push"), candidateFacts(pushA, "push")],
        trunk: [candidateFacts(trunk, "trunk")],
      },
    }),
    scenario: bind({
      availableDays: [1, 3],
      sessions: [{ day: 1, durationMinutes: 21, requiredMinutes: 19 }, { day: 3, durationMinutes: 22, requiredMinutes: 22 }],
      budgetMinutes: 43,
      checks: {
        stimulusDistribution: "met", frequency: "met", recovery: "met", complementarity: "met", muscleBalanceAudit: "met",
      },
    }),
  };
}

function evaluate(input, at = 100) {
  return evaluateSportPlanning(input, structuredClone(input.validity.snapshot), at);
}

function ranking(result, needId) {
  return result.needs.find((need) => need.needId === needId).selection.ranking
    .map(({ candidate }) => candidate.identity.id);
}

test("OR-01: las cinco evaluaciones se coordinan en una instantánea, con estímulos por necesidad", () => {
  const input = fixture();
  const result = evaluate(input, 110);
  assert.equal(result.status, "READY_FOR_PRESCRIPTION_REVIEW");
  assert.deepEqual(result.blockers, []);
  assert.equal(result.validity.evaluatedAt, 110);
  assert.equal(result.coverage.status, "STRUCTURALLY_SUFFICIENT");
  assert.equal(result.feasibility.status, "FIXTURE_VIABILITY_ACCREDITED");
  assert.deepEqual(ranking(result, "push"), ["fixture-A", "fixture-B"]);
  assert.deepEqual(ranking(result, "trunk"), ["fixture-C"]);
  assert.ok(result.assessments.every(({ eligible, policy }) => eligible && policy.version === "1"));
  assert.deepEqual(result.needs.map(({ selection, needId }) => [
    selection.scope.needId, selection.scope.contextRef, selection.scope.stimulusId, selection.policy.version, needId,
  ]), [
    ["push", "fixture-athlete", "fixture-force", "1", "push"],
    ["trunk", "fixture-athlete", "fixture-control", "1", "trunk"],
  ]);
  assert.equal(Object.hasOwn(result, "plan"), false);
});

test("OR-02: exclusión sobrevenida invalida el resultado previo y el candidato deja de contar", () => {
  const before = fixture();
  const ready = evaluate(before);
  const after = fixture();
  after.validity.snapshot.exclusionsRevision = "exclusions-2";
  after.facts.data.excludedIdentityIds = ["fixture-A", "fixture-C"];
  assert.deepEqual(checkPlanningFreshness(ready.validity, after.validity.snapshot, 101),
    { current: false, findings: ["EXCLUSIONS_CHANGED"] });
  assert.equal(evaluateSportPlanning(before, after.validity.snapshot, 101).status, "STALE_SNAPSHOT");
  const result = evaluate(after, 101);
  assert.equal(result.status, "DIAGNOSTIC_ONLY");
  assert.deepEqual(ranking(result, "push"), ["fixture-B"]);
  assert.equal(result.coverage.status, "CONTEXT_UNSUPPORTED");
  assert.ok(result.assessments.find((entry) => entry.identity.id === "fixture-C").reasons
    .some(({ code }) => code === "PREVENTIVE_EXCLUSION"));
});

test("OR-03: una versión de política nueva invalida el resultado y no permite reutilizar la anterior", () => {
  const input = fixture();
  const old = evaluate(input);
  const current = { ...input.validity.snapshot, policy: { id: "fixture-policy", version: "2" } };
  assert.deepEqual(checkPlanningFreshness(old.validity, current, 101), { current: false, findings: ["POLICY_CHANGED"] });
  assert.equal(evaluateSportPlanning(input, current, 101).status, "STALE_SNAPSHOT");
  input.validity.snapshot = current;
  assert.deepEqual(evaluate(input, 101), { status: "INCOHERENT_SNAPSHOT", issues: ["POLICY_OUT_OF_SCOPE"] });
});

test("OR-04: equipo, configuración y catálogo se revalidan por separado", () => {
  const input = fixture();
  for (const [field, reason] of [
    ["equipmentRevision", "EQUIPMENT_OR_CONFIGURATION_CHANGED"],
    ["configurationsRevision", "CONFIGURATIONS_CHANGED_OR_UNCONFIRMED"],
    ["catalogRevision", "CATALOG_CHANGED"],
  ]) {
    const result = evaluateSportPlanning(input, { ...input.validity.snapshot, [field]: "changed" }, 101);
    assert.deepEqual(result, { status: "STALE_SNAPSHOT", freshness: { current: false, findings: [reason] } });
  }
  // El cambio real de configuración tampoco hereda las antiguas aprobación, evidencia y prioridad.
  const member = input.facts.data.candidatesByNeed.trunk[0];
  member.configuration = { ...member.configuration, version: "2" };
  input.validity.snapshot.configurationsRevision = "configuration-2";
  const fresh = evaluate(input, 101);
  assert.equal(fresh.status, "DIAGNOSTIC_ONLY");
  assert.equal(fresh.coverage.status, "CONTEXT_UNSUPPORTED");
  assert.deepEqual(ranking(fresh, "trunk"), []);
});

test("OR-05: evidencia revocada actualiza la revisión y se retira de los hechos reevaluados", () => {
  const before = evaluate(fixture());
  const after = fixture();
  after.validity.snapshot.evidenceRevision = "evidence-2";
  after.facts.data.candidatesByNeed.trunk[0].evidence = [];
  assert.deepEqual(checkPlanningFreshness(before.validity, after.validity.snapshot, 101),
    { current: false, findings: ["EVIDENCE_CHANGED"] });
  const fresh = evaluate(after, 101);
  assert.equal(fresh.status, "DIAGNOSTIC_ONLY");
  assert.equal(fresh.coverage.status, "CONTEXT_INCOMPLETE");
  assert.deepEqual(ranking(fresh, "trunk"), []);
});

test("OR-06: una evidencia caduca antes que el paquete y limita la vigencia del resultado", () => {
  const input = fixture();
  input.facts.data.candidatesByNeed.trunk[0].evidence[0].expiresAt = 150;
  const before = evaluate(input, 149);
  assert.equal(before.status, "READY_FOR_PRESCRIPTION_REVIEW");
  assert.equal(before.validity.validUntil, 150);
  assert.ok(before.needs.every(({ selection }) => selection.validity.validUntil === 150));
  assert.deepEqual(checkPlanningFreshness(before.validity, input.validity.snapshot, 150),
    { current: false, findings: ["EVALUATION_EXPIRED"] });
  const after = evaluate(input, 150);
  assert.equal(after.status, "DIAGNOSTIC_ONLY");
  assert.equal(after.coverage.status, "CONTEXT_INCOMPLETE");
});

test("OR-07: paquetes de instantáneas distintas se rechazan antes de producir dictámenes", () => {
  const input = fixture();
  const foreign = fixture();
  foreign.facts.snapshotRef = "other-snapshot";
  foreign.scenario.snapshotRef = "other-snapshot";
  foreign.policy.snapshotRef = "other-snapshot";
  assert.deepEqual(evaluate({ ...input, facts: foreign.facts, scenario: foreign.scenario, policy: foreign.policy }),
    { status: "INCOHERENT_SNAPSHOT", issues: ["POLICY_SNAPSHOT_MISMATCH", "FACTS_SNAPSHOT_MISMATCH", "SCENARIO_SNAPSHOT_MISMATCH"] });
});

test("OR-08: inyectar dictámenes previos no sustituye los hechos ni transfiere aprobación ajena", () => {
  const previous = evaluate(fixture());
  const input = fixture();
  const member = input.facts.data.candidatesByNeed.trunk[0];
  member.approval.scope.contextRef = "other-athlete";
  member.evidence[0].scope.contextRef = "other-athlete";
  const result = evaluate({ ...input, assessments: previous.assessments, coverage: previous.coverage, needs: previous.needs });
  assert.equal(result.status, "DIAGNOSTIC_ONLY");
  assert.deepEqual(result.blockers, ["COVERAGE_UNSUPPORTED", "FEASIBILITY_PENDING", "REQUIRED_PRIORITY_UNRESOLVED"]);
  assert.equal(result.coverage.needs.find(({ needId }) => needId === "trunk").reason, "NO_ELIGIBLE_CANDIDATE");

  member.approval.scope = { ...member.approval.scope, contextRef: input.validity.snapshot.scope.contextRef };
  const foreignEvidence = evaluate(input);
  assert.equal(foreignEvidence.coverage.status, "CONTEXT_INCOMPLETE");
  assert.deepEqual(ranking(foreignEvidence, "trunk"), []);
});

test("OR-09: la cobertura suficiente no suple factibilidad pendiente o inviable", () => {
  const input = fixture();
  delete input.scenario.data.checks.recovery;
  const pending = evaluate(input);
  assert.equal(pending.coverage.status, "STRUCTURALLY_SUFFICIENT");
  assert.equal(pending.status, "DIAGNOSTIC_ONLY");
  assert.deepEqual(pending.blockers, ["FEASIBILITY_PENDING"]);
  input.scenario.data.checks.recovery = "unmet";
  assert.deepEqual(evaluate(input).blockers, ["CYCLE_NOT_VIABLE"]);
  delete input.scenario;
  assert.deepEqual(evaluate(input).blockers, ["FEASIBILITY_PENDING"]);
});

test("OR-10: permutar candidatos, políticas y necesidades no cambia el resultado ni muta el paquete", () => {
  const input = fixture();
  const before = structuredClone(input);
  const expected = evaluate(input);
  assert.deepEqual(input, before);
  input.policy.data.needs = Object.fromEntries(Object.entries(input.policy.data.needs).reverse());
  input.policy.data.selectionByNeed.push.priorities.reverse();
  input.facts.data.candidatesByNeed.push.reverse();
  assert.deepEqual(evaluate(input), expected);
});

test("OR-11: contexto, referencia, horizonte y tiempo inválido impiden evaluar", () => {
  const input = fixture();
  const snapshot = input.validity.snapshot;
  for (const [current, at, reason] of [
    [{ ...snapshot, scope: { ...snapshot.scope, contextRef: "new-context" } }, 101, "CONTEXT_OR_REQUEST_CHANGED"],
    [{ ...snapshot, snapshotRef: "new-snapshot" }, 101, "SNAPSHOT_CHANGED_OR_UNCONFIRMED"],
    [snapshot, 200, "EVALUATION_EXPIRED"],
    [snapshot, 99, "INVALID_VALIDITY_WINDOW"],
  ]) {
    const result = evaluateSportPlanning(input, current, at);
    assert.deepEqual(result, { status: "STALE_SNAPSHOT", freshness: { current: false, findings: [reason] } });
  }
});

test("OR-12: sin prioridad acreditada o sin necesidad obligatoria no se habilita la revisión", () => {
  const input = fixture();
  delete input.policy.data.selectionByNeed.trunk;
  const result = evaluate(input);
  assert.equal(result.feasibility.status, "FIXTURE_VIABILITY_ACCREDITED");
  assert.equal(result.status, "DIAGNOSTIC_ONLY");
  assert.deepEqual(result.blockers, ["REQUIRED_PRIORITY_UNRESOLVED"]);
  input.policy.data.needs = {};
  assert.deepEqual(evaluate(input).blockers, ["NO_REQUIRED_NEEDS"]);
});

test("OR-13: no se aceptan hechos duplicados para la misma referencia en una necesidad", () => {
  const input = fixture();
  const candidates = input.facts.data.candidatesByNeed.push;
  candidates.push({ ...candidates[0], evidence: [] });
  assert.deepEqual(evaluate(input), { status: "INCOHERENT_SNAPSHOT", issues: ["DUPLICATE_CANDIDATE_FACTS"] });
});
