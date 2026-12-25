import test from "node:test";
import assert from "node:assert/strict";

import { evaluateExerciseEligibility } from "../src/services/exercise-eligibility.domain.ts";
import { evaluateStructuralCoverage } from "../src/services/exercise-coverage.domain.ts";
import { evaluateCycleFeasibility } from "../src/services/cycle-feasibility.domain.ts";

const policyKey = { id: "fixture-policy", version: "1" };
const required = { kind: "required" };
const strength = { push: required, pull: required, knee: required, hinge: required };
const hybrid = {
  ...strength, running: required, power: required, explosiveness: required, reactivity: required,
  outdoorRunning: { kind: "contextual", contextId: "outdoor" },
};

function assess(needId, { id = "fixture-reference", missing = false, excluded = false, policy = policyKey } = {}) {
  const scope = {
    identity: { id, version: "1" }, configuration: { id: "fixture-config", version: "1" },
    needId, contextRef: "fixture-context", policy,
  };
  return evaluateExerciseEligibility({
    ...scope,
    policy: {
      ...policy,
      requirements: { setup: { kind: "contextual", required: true, allowedSources: ["context_check"] } },
    },
    approval: { scope, status: "approved" },
    evidence: missing ? [] : [
      { scope, requirementId: "setup", ref: "fixture-evidence", source: "context_check", outcome: "confirmed" },
    ],
    excludedIdentityIds: excluded ? [id] : [],
  });
}

function cover(needs, assessments, requestedContextIds = [], cycleCheckIds = []) {
  return evaluateStructuralCoverage({
    policy: { ...policyKey, needs, cycleCheckIds }, requestedContextIds, assessments,
  });
}

function viableFixture() {
  return {
    availableDays: [1, 3],
    sessions: [
      { day: 1, durationMinutes: 21, requiredMinutes: 20 },
      { day: 3, durationMinutes: 22, requiredMinutes: 22 },
    ],
    budgetMinutes: 43,
    checks: { stimulusDistribution: "met", frequency: "met", complementarity: "met", recovery: "met" },
  };
}

test("CO-01: fuerza sin bisagra elegible no queda cubierta", () => {
  const result = cover(strength, ["push", "pull", "knee"].map((id) => assess(id)));
  assert.equal(result.status, "CONTEXT_UNSUPPORTED");
  assert.deepEqual(result.needs[0], { needId: "hinge", required: true, reason: "NO_ELIGIBLE_CANDIDATE" });
});

test("CO-02: una comprobación de equipo pendiente deja el contexto incompleto", () => {
  const assessments = ["push", "pull", "knee"].map((id) => assess(id));
  const result = cover(strength, [...assessments, assess("hinge", { missing: true })]);
  assert.equal(result.status, "CONTEXT_INCOMPLETE");
  assert.equal(result.needs[0].reason, "AWAITING_INFORMATION");
});

test("CO-03: cobertura suficiente con presupuesto de ciclo o de sesión insuficiente", () => {
  const coverage = cover(strength, Object.keys(strength).map((id) => assess(id)));
  assert.equal(coverage.status, "STRUCTURALLY_SUFFICIENT");
  const expected = { status: "CYCLE_NOT_VIABLE", findings: [{ checkId: "timeBudget", outcome: "unmet" }] };
  assert.deepEqual(evaluateCycleFeasibility(coverage, { ...viableFixture(), budgetMinutes: 42 }), expected);
  const scenario = viableFixture();
  scenario.sessions[0].requiredMinutes = 22;
  assert.deepEqual(evaluateCycleFeasibility(coverage, scenario), expected);
});

test("CO-04: solicitar exterior activa su necesidad; cinta y bici no la satisfacen", () => {
  const assessments = Object.keys(hybrid).filter((id) => id !== "outdoorRunning").map((id) => assess(id));
  assessments.push(assess("cycling"));
  const result = cover(hybrid, assessments, ["outdoor"]);
  assert.equal(result.status, "CONTEXT_UNSUPPORTED");
  assert.deepEqual(result.needs.find((need) => need.needId === "outdoorRunning"),
    { needId: "outdoorRunning", required: true, reason: "NO_ELIGIBLE_CANDIDATE" });
});

test("CO-05: el híbrido interior requiere potencia, explosividad y reactividad, pero no exterior", () => {
  const base = [...Object.keys(strength), "running"];
  const partial = cover(hybrid, base.map((id) => assess(id)));
  assert.equal(partial.status, "CONTEXT_UNSUPPORTED");
  assert.deepEqual(partial.needs.filter(({ reason }) => reason === "NO_ELIGIBLE_CANDIDATE").map(({ needId }) => needId),
    ["explosiveness", "power", "reactivity"]);
  assert.equal(evaluateCycleFeasibility(partial, viableFixture()).status, "FEASIBILITY_PENDING");
  const complete = cover(hybrid, [...base, "power", "explosiveness", "reactivity"].map((id) => assess(id)));
  assert.equal(complete.status, "STRUCTURALLY_SUFFICIENT");
  assert.equal(complete.needs.find((need) => need.needId === "outdoorRunning").reason, "CONTEXT_NOT_REQUESTED");
  assert.deepEqual(evaluateCycleFeasibility(complete, viableFixture()),
    { status: "FIXTURE_VIABILITY_ACCREDITED", findings: [] });
});

test("CO-06: complementarios ausentes no bloquean; la cobertura repetida no compensa huecos", () => {
  const needs = { hinge: required, accessory: { kind: "complementary" } };
  const assessments = [assess("hinge"), assess("hinge", { id: "fixture-redundant" })];
  const result = cover(needs, assessments);
  assert.equal(result.status, "STRUCTURALLY_SUFFICIENT");
  assert.equal(result.needs[0].reason, "NO_ELIGIBLE_CANDIDATE");
  assert.deepEqual(result, cover(needs, assessments.slice(0, 1)));
  assert.equal(cover({ ...needs, knee: required }, assessments).status, "CONTEXT_UNSUPPORTED");
});

test("CO-07: excluidos o con otra política no cuentan, ni siquiera como información pendiente", () => {
  const excluded = assess("hinge", { excluded: true, missing: true });
  assert.ok(excluded.reasons.some(({ code }) => code === "PREVENTIVE_EXCLUSION"));
  const otherVersion = assess("hinge", { policy: { ...policyKey, version: "2" } });
  const result = cover({ hinge: required }, [excluded, otherVersion]);
  assert.equal(result.status, "CONTEXT_UNSUPPORTED");
});

test("CO-08: una referencia cubre varias necesidades solo con un dictamen positivo por aporte", () => {
  const needs = { hinge: required, knee: required };
  assert.equal(cover(needs, [assess("hinge"), assess("knee", { missing: true })]).status, "CONTEXT_INCOMPLETE");
  assert.equal(cover(needs, [assess("hinge"), assess("knee")]).status, "STRUCTURALLY_SUFFICIENT");
});

test("CO-09: la auditoría muscular es de ciclo y su ausencia deja factibilidad pendiente", () => {
  const coverage = cover({ trunk: required }, [assess("trunk")], [], ["muscleBalanceAudit"]);
  const scenario = viableFixture();
  delete scenario.checks.recovery;
  delete scenario.sessions[0].requiredMinutes;
  assert.equal(coverage.needs.length, 1);
  assert.deepEqual(evaluateCycleFeasibility(coverage, scenario), {
    status: "FEASIBILITY_PENDING",
    findings: ["muscleBalanceAudit", "recovery", "timeBudget"].map((checkId) => ({ checkId, outcome: "unknown" })),
  });
  scenario.checks.muscleBalanceAudit = "unmet";
  assert.equal(evaluateCycleFeasibility(coverage, scenario).status, "CYCLE_NOT_VIABLE");
});

test("CO-10: motivos estables, sin ocultar incertidumbre junto a faltantes ni ignorar calendario", () => {
  const needs = { knee: required, hinge: required, push: required };
  const assessments = [assess("push"), assess("knee", { missing: true })];
  const result = cover(needs, assessments);
  assert.equal(result.status, "CONTEXT_UNSUPPORTED");
  assert.deepEqual(result.needs.map(({ reason }) => reason),
    ["NO_ELIGIBLE_CANDIDATE", "AWAITING_INFORMATION", "ELIGIBLE_CONTRIBUTION"]);
  assert.deepEqual(result, cover({ push: required, hinge: required, knee: required }, [...assessments].reverse()));

  const coverage = cover({ push: required }, [assess("push")], [], ["zCheck", "aCheck"]);
  const fixture = viableFixture();
  fixture.availableDays = [3];
  const outcome = evaluateCycleFeasibility(coverage, fixture);
  assert.deepEqual(outcome, {
    status: "CYCLE_NOT_VIABLE",
    findings: [
      { checkId: "aCheck", outcome: "unknown" }, { checkId: "schedule", outcome: "unmet" },
      { checkId: "zCheck", outcome: "unknown" },
    ],
  });
  fixture.sessions.reverse();
  assert.deepEqual(outcome, evaluateCycleFeasibility({ ...coverage, cycleCheckIds: ["aCheck", "zCheck"] }, fixture));
});
