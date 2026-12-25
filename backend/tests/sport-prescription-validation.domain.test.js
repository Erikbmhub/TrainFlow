import test from "node:test";
import assert from "node:assert/strict";

import {
  areRunningMeasurementsComparable, validateSportPrescription,
} from "../src/services/sport-prescription-validation.domain.ts";

const need = (role, intensity) => ({ role, intensity, stimulusId: `fixture-${role}` });

function exercise(id, needId = "press", role = "strength") {
  return {
    needId, stimulusId: `fixture-${role}`, familyId: `fixture-${needId}`, method: "resistance",
    repetitions: { min: 4, max: 6 }, load: { unit: "kg", value: 12, basis: "external_total" },
    targetRpe: { scale: "rir_rpe", value: 7 }, contributions: [{ region: "chest", kind: "direct" }],
    sets: [1, 2].map((number) => ({ id: `${id}-${number}`, workSeconds: 20 })),
  };
}

function session(day, member) {
  return {
    day, preparationSeconds: 60, reserveSeconds: 20, maxSeconds: 215,
    blocks: [{ method: "straight", exercise: member, betweenRoundsSeconds: 90, transitionAfterSeconds: 5 }],
  };
}

function fixture() {
  const policy = {
    schemaVersion: 1, key: { id: "fixture-policy", version: "2" }, objective: "strength",
    profile: { kind: "custom", emphasis: ["chest"] }, levels: { resistance: "intermediate" },
    needs: { press: need("strength", "force") },
    frequency: { regions: { chest: "applicable" }, recovery: { status: "unassessed", constraintRefs: [] } },
    provenance: { sourceRef: "fixture-source", approval: { status: "draft" } },
  };
  const draft = { schemaVersion: 1, policy: { ...policy.key }, weeks: [
    { week: 1, sessions: [session(1, exercise("a")), session(4, exercise("b"))] },
  ] };
  return { policy, draft, first: draft.weeks[0].sessions[0].blocks[0].exercise };
}

const codes = ({ issues, notices }) => [...issues, ...notices].map(({ code }) => code);

test("PV-01: contrato completo, aprobación declarada independiente y ninguna autorización", () => {
  const { policy, draft } = fixture();
  for (const approval of [{ status: "draft" }, { status: "approved", decisionRef: "fixture-decision" }, { status: "revoked" }]) {
    policy.provenance.approval = approval;
    const result = validateSportPrescription(policy, draft);
    assert.equal(result.structurallyValid, true);
    assert.equal(result.declaredApproval, approval.status);
    assert.equal(result.operationallyAuthorized, false);
    assert.equal(result.sportingFeasibility, "NOT_ACCREDITED");
    assert.deepEqual(result.weeks[0].volume[0], { region: "chest", directSets: 4, indirectSets: 0, exposureDays: [1, 4] });
  }
});

test("PV-02: no se aceptan versiones ajenas, aprobación sin referencia ni políticas incompletas", () => {
  const { policy, draft } = fixture();
  draft.policy.version = "1";
  policy.provenance.approval = { status: "approved", decisionRef: " " };
  policy.needs = {};
  const result = validateSportPrescription(policy, draft);
  assert.equal(result.structurallyValid, false);
  for (const code of ["PRESCRIPTION_POLICY_MISMATCH", "MISSING_POLICY_PROVENANCE", "MISSING_OBJECTIVE_ROLE"]) {
    assert.ok(codes(result).includes(code));
  }
});

test("PV-03: hipertrofia admite rangos altos, pero no rangos invertidos o cargas incompatibles", () => {
  const { policy, draft, first } = fixture();
  policy.objective = "hypertrophy";
  policy.needs.press = need("volume", "volume");
  for (const { blocks } of draft.weeks[0].sessions) {
    blocks[0].exercise.stimulusId = "fixture-volume";
    blocks[0].exercise.repetitions = { min: 18, max: 25 };
  }
  assert.equal(validateSportPrescription(policy, draft).structurallyValid, true);
  first.repetitions = { min: 25, max: 18 };
  first.load = { unit: "km", value: 12 };
  const result = validateSportPrescription(policy, draft);
  assert.ok(codes(result).includes("INVALID_REPETITION_RANGE"));
  assert.ok(codes(result).includes("INCOMPATIBLE_LOAD"));
});

test("PV-04: RPE objetivo y registrado distintos y validados por separado", () => {
  const { policy, draft, first } = fixture();
  first.sets[0].recordedRpe = 9;
  const input = structuredClone(draft);
  assert.equal(validateSportPrescription(policy, draft).structurallyValid, true);
  assert.deepEqual(draft, input);
  first.targetRpe.scale = "aerobic_rpe";
  first.sets[0].recordedRpe = 11;
  const result = validateSportPrescription(policy, draft);
  assert.ok(codes(result).includes("INVALID_TARGET_RPE"));
  assert.ok(codes(result).includes("INVALID_RECORDED_RPE"));
});

test("PV-05: duplicar series o repetir ejercicios el mismo día no simula frecuencia", () => {
  const { policy, draft } = fixture();
  const [day] = draft.weeks[0].sessions;
  day.blocks.push(structuredClone(day.blocks[0]));
  draft.weeks[0].sessions.pop();
  const result = validateSportPrescription(policy, draft);
  assert.ok(codes(result).includes("DUPLICATE_OR_INVALID_SET"));
  assert.ok(codes(result).includes("INSUFFICIENT_WEEKLY_EXPOSURES"));
  assert.equal(result.weeks[0].budgets[0].physicalSets, 2);
  assert.deepEqual(result.weeks[0].volume[0].exposureDays, [1]);
});

test("PV-06: indirecto se informa separado; solo acredita día con regla en alcance", () => {
  const { policy, draft } = fixture();
  policy.frequency.regions.arms = "applicable";
  for (const { blocks } of draft.weeks[0].sessions) {
    blocks[0].exercise.contributions.push({ kind: "indirect", region: "arms", evidenceRef: "fixture-proof" });
  }
  const unchecked = validateSportPrescription(policy, draft);
  assert.deepEqual(unchecked.weeks[0].volume[0], { region: "arms", directSets: 0, indirectSets: 4, exposureDays: [] });
  assert.ok(codes(unchecked).includes("INDIRECT_EXPOSURE_UNACCREDITED"));
  assert.ok(codes(unchecked).includes("INSUFFICIENT_WEEKLY_EXPOSURES"));
  policy.indirectExposureRules = [{ region: "arms", familyId: "fixture-press", needId: "press", evidenceRef: "fixture-proof" }];
  const checked = validateSportPrescription(policy, draft);
  assert.deepEqual(checked.weeks[0].volume[0].exposureDays, [1, 4]);
  assert.equal(checked.weeks[0].budgets[0].physicalSets, 2);
});

test("PV-07: una superserie compatible puede combinar regiones del mismo grupo sin sumar pausas dobles", () => {
  const { policy, draft, first } = fixture();
  const second = exercise("c");
  second.familyId = "fixture-distinct-press";
  first.contributions[0].region = "chest-upper";
  second.contributions[0].region = "chest-lower";
  const day = draft.weeks[0].sessions[0];
  day.maxSeconds = 270;
  day.blocks = [{
    method: "superset", components: [first, second], compatibilityEvidenceRef: "fixture-compatible",
    betweenRoundsSeconds: 90, betweenComponentsSeconds: 5, transitionAfterSeconds: 10,
  }];
  const result = validateSportPrescription(policy, draft);
  assert.deepEqual(result.weeks[0].budgets[0], {
    day: 1, preparation: 60, work: 80, rest: 90, transitions: 20, reserve: 20, max: 270, total: 270,
    fits: true, physicalSets: 4,
  });
  assert.equal(result.structurallyValid, true);
  day.blocks[0].compatibilityEvidenceRef = "";
  assert.ok(codes(validateSportPrescription(policy, draft)).includes("INVALID_ROUNDS_OR_SUPERSET"));
});

test("PV-08: pasarse del tiempo bloquea y caber no acredita recuperación", () => {
  const { policy, draft } = fixture();
  draft.weeks[0].sessions[0].maxSeconds = 214;
  const result = validateSportPrescription(policy, draft);
  assert.ok(codes(result).includes("TIME_BUDGET_EXCEEDED_OR_INVALID"));
  assert.ok(codes(result).includes("RECOVERY_NOT_CONFIRMED"));
  assert.equal(result.weeks[0].budgets[1].fits, true);
  assert.equal(result.sportingFeasibility, "NOT_ACCREDITED");
});

test("PV-09: masculino, femenino y personalizado son énfasis editables, no permisos", () => {
  const { policy, draft } = fixture();
  for (const [kind, emphasis] of [["male", ["upper-back"]], ["female", ["glutes", "legs"]], ["custom", []]]) {
    policy.profile = { kind, emphasis };
    const result = validateSportPrescription(policy, draft);
    assert.equal(result.structurallyValid, true);
    assert.equal(result.operationallyAuthorized, false);
  }
});

test("PV-10: renombrar una política de fuerza no basta para Cuerpo griego o híbrido", () => {
  const { policy, draft } = fixture();
  policy.objective = "cuerpo_griego";
  assert.deepEqual(validateSportPrescription(policy, draft).issues.map(({ path }) => path),
    ["policy.needs.volume", "policy.needs.functional"]);
  policy.needs.volume = need("volume", "force");
  policy.needs.functional = need("functional", "quality");
  assert.ok(codes(validateSportPrescription(policy, draft)).includes("INCOMPATIBLE_STIMULUS"));
  policy.needs.volume.intensity = "volume";
  assert.equal(validateSportPrescription(policy, draft).structurallyValid, true);
  assert.deepEqual(validateSportPrescription(policy, draft).notices
    .filter(({ code }) => code === "UNREPRESENTED_WEEKLY_ROLE").map(({ path }) => path),
  ["draft.weeks.0.roles.volume", "draft.weeks.0.roles.functional"]);
  policy.objective = "hybrid";
  assert.deepEqual(validateSportPrescription(policy, draft).issues.map(({ path }) => path),
    ["policy.needs.running", "policy.needs.power", "policy.needs.explosiveness", "policy.needs.reactivity"]);
});

test("PV-11: Running representa objetivos, horizontes y base comparable sin generar programa", () => {
  const { policy, draft } = fixture();
  const capacity = { mode: "outdoor", timeBasis: "active", comparisonRef: "fixture-surface", distanceMeters: 800, durationSeconds: 315 };
  policy.needs.run = need("running", "aerobic");
  policy.levels.running = "beginner";
  for (const [distance, horizonWeeks] of [[5000, 7], [10000, 12], [20000, 18]]) {
    policy.running = { mode: "combined", targetMeters: distance, horizonWeeks, initialCapacity: capacity };
    assert.equal(validateSportPrescription(policy, draft).structurallyValid, true);
  }
  policy.objective = "running";
  policy.running.mode = "standalone";
  delete policy.needs.press;
  for (const { blocks } of draft.weeks[0].sessions) {
    const { sets, contributions } = blocks[0].exercise;
    blocks[0].exercise = { method: "running", needId: "run", stimulusId: "fixture-running", familyId: "fixture-running",
      sets, contributions };
  }
  const result = validateSportPrescription(policy, draft);
  assert.equal(result.structurallyValid, true);
  assert.equal(Object.hasOwn(result, "program"), false);
  assert.equal(areRunningMeasurementsComparable(capacity, { ...capacity, durationSeconds: 290 }), true);
  assert.equal(areRunningMeasurementsComparable(capacity, { ...capacity, mode: "treadmill" }), false);
  assert.equal(areRunningMeasurementsComparable(capacity, { ...capacity, timeBasis: "elapsed" }), false);
});

test("PV-12: frecuencia se evalúa por semana y los aplazamientos explican carencias", () => {
  const { policy, draft } = fixture();
  const [one, two] = draft.weeks[0].sessions;
  draft.weeks = [{ week: 1, sessions: [one] }, { week: 2, sessions: [two] }];
  const result = validateSportPrescription(policy, draft);
  assert.equal(result.notices.filter(({ code }) => code === "INSUFFICIENT_WEEKLY_EXPOSURES").length, 2);
  policy.frequency.regions.chest = { deferredReason: "fixture recovery limit" };
  const deferred = validateSportPrescription(policy, draft);
  assert.equal(deferred.notices.filter(({ code }) => code === "FREQUENCY_DEFERRED").length, 2);
  assert.deepEqual(deferred.weeks.map(({ volume }) => volume[0].exposureDays), [[1], [4]]);
});
