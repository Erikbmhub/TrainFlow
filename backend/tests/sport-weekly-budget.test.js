import assert from "node:assert/strict";
import test from "node:test";

import { prepareSportCandidates } from "../src/services/sport-candidate-preparation.domain.ts";
import { resolveSportPolicy } from "../src/services/sport-policy-resolution.domain.ts";
import { validatePrescriptionPolicy, validateSportPrescription } from "../src/services/sport-prescription-validation.domain.ts";
import { compositionExercise, draftFor, straightCompositionBlock } from "../src/services/sport-weekly-assignment.domain.ts";
import { evaluateWeeklySportBudget, resolveWeeklySportBudget } from "../src/services/sport-weekly-budget.domain.ts";
import { matrix, registry } from "./fixtures/catalog-v2-documentary.fixture.js";
import { contextFor, evidenceFor, request, resolved } from "./fixtures/sport-policy-context.fixture.js";

const bench = "bench-press-barbell-flat";
const resistance = {
  method: "resistance", repetitions: { min: 8, max: 8 }, load: { unit: "bodyweight" },
  targetRpe: { scale: "rir_rpe", value: 7 },
};

function assertTrace(trace) {
  assert.equal(trace.version, "f2-synthetic-budget-v1");
  assert.equal(trace.validation, "PROVISIONAL_NOT_OPERATIONALLY_VALIDATED");
  assert.ok(trace.interpretation && trace.syntheticAssumption && trace.directEvidence.length);
  for (const source of trace.directEvidence) {
    assert.ok(source.pmid || source.doi);
    assert.ok(source.url && source.population && source.context && source.supportedDose && source.limitations);
  }
}

test("F.2: 576 configuraciones resuelven presupuestos deterministas, independientes de la agenda", () => {
  const profiles = [{ kind: "neutral" }, { kind: "male" }, { kind: "female" },
    { kind: "custom", emphasis: ["hamstrings", "chest", "hip-abductors"] }];
  let total = 0;
  for (const objective of ["strength", "hypertrophy", "cuerpo_griego"]) {
    for (const level of ["beginner", "intermediate", "expert"]) {
      for (const phase of ["entry", "habitual"]) {
        for (const profile of profiles) {
          const facts = { objective, level, phase, profile };
          const baseline = resolveWeeklySportBudget(resolved(facts));
          assertTrace(baseline.rationale);
          for (const sessions of [3, 4, 5, 6]) {
            for (const minutes of [60, 90]) {
              const policy = resolved({ ...facts, sessions, minutes });
              assert.deepEqual(validatePrescriptionPolicy(policy.prescription), []);
              const budget = resolveWeeklySportBudget(policy);
              assert.deepEqual(budget, baseline);
              assert.equal(budget.scope, "SYNTHETIC_ONLY");
              assert.equal(budget.operationallyAuthorized || budget.persistableAsPlan, false);
              assert.equal(budget.minima.groupFrequency.length, 10);
              assert.ok(budget.minima.groupFrequency.every(({ minDays }) => minDays === 2));
              const required = policy.prescription.completion.criteria
                .filter(({ kind, importance }) => kind === "need" && importance === "required")
                .map(({ needId }) => needId);
              assert.deepEqual(budget.minima.requiredPatternIds, required);
              assert.ok(budget.patterns.every(({ methods }) => methods.length));
              for (const method of budget.patterns.flatMap(({ methods }) => methods)) assertTrace(method.rationale);
              assert.ok(budget.directCredits.every(({ preferred, maxDirect }) => !preferred || preferred[1] === maxDirect));
              total++;
            }
          }
        }
      }
    }
  }
  assert.equal(total, 576);
});

test("F.2: las fases y niveles cambian la dosis; el énfasis ordenado no añade volumen ni degrada mínimos", () => {
  const habitual = resolveWeeklySportBudget(resolved({ level: "expert" }));
  const entry = resolveWeeklySportBudget(resolved({ level: "expert", phase: "entry" }));
  const beginner = resolveWeeklySportBudget(resolved({ level: "beginner" }));
  const custom = resolveWeeklySportBudget(resolved({ level: "expert",
    profile: { kind: "custom", emphasis: ["glutes", "chest"] } }));
  const reverse = resolveWeeklySportBudget(resolved({ level: "expert",
    profile: { kind: "custom", emphasis: ["chest", "glutes"] } }));
  assert.ok(entry.ceilings.resistanceSets < habitual.ceilings.resistanceSets);
  assert.ok(beginner.directCredits.find(({ region }) => region === "chest").maxDirect
    < habitual.directCredits.find(({ region }) => region === "chest").maxDirect);
  assert.deepEqual(custom.ceilings, habitual.ceilings);
  assert.deepEqual(custom.minima, habitual.minima);
  assert.deepEqual(custom.patterns, habitual.patterns);
  assert.deepEqual(custom.directCredits.find(({ region }) => region === "glutes").preferred, [8, 12]);
  assert.equal(custom.directCredits.find(({ region }) => region === "glutes").priority, 1);
  assert.equal(reverse.directCredits.find(({ region }) => region === "glutes").priority, 2);
  assert.equal(custom.directCredits.find(({ region }) => region === "biceps").priority, null);
});

test("F.2: los papeles de fuerza, volumen y función no se intercambian ni absolutizan", () => {
  const budgets = Object.fromEntries(["strength", "hypertrophy", "cuerpo_griego"].map((objective) =>
    [objective, resolveWeeklySportBudget(resolved({ objective }))]));
  const slots = (objective) => budgets[objective].patterns.filter(({ pattern }) => pattern === "EMPUJE");
  assert.deepEqual(slots("strength").map(({ role }) => role), ["strength"]);
  assert.deepEqual(slots("hypertrophy").map(({ role }) => role), ["volume"]);
  const [force, support] = slots("cuerpo_griego");
  assert.equal(force.importance, "required");
  assert.equal(support.importance, "preferred");
  assert.equal(support.purpose, "COMPLEMENT_PRIMARY");
  const forceBand = force.methods[0].band;
  const volumeBand = support.methods[0].band;
  assert.deepEqual(forceBand.sets, [2, 3]);
  assert.deepEqual(volumeBand.sets, [2, 4]);
  for (const dimension of ["reps", "relativePercent", "pauseSeconds"]) {
    assert.notDeepEqual(forceBand[dimension], volumeBand[dimension]);
  }
  const functionBand = budgets.cuerpo_griego.patterns.find(({ pattern }) => pattern === "TRONCO").methods[0].band;
  assert.deepEqual(functionBand.workSeconds, [20, 40]);
  assert.equal(functionBand.targetRpe, undefined);
  assert.deepEqual(budgets.hypertrophy.ceilings.primaryRoleSets, { strength: 0, volume: 50 });
  assert.deepEqual(budgets.cuerpo_griego.rationale.directEvidence.map(({ pmid }) => pmid), [41843416, 41343037]);
});

test("F.2: admite tuplas ofertadas de 2, 3 y 4 series sin forzar cuatro ni eludir vetos", () => {
  const policy = resolved({ objective: "hypertrophy", phase: "habitual", level: "expert",
    profile: { kind: "custom", emphasis: ["chest"] } });
  const context = contextFor(policy);
  const needId = "EMPUJE:volume";
  const entry = evidenceFor(policy, context, needId, bench);
  entry.doses = [2, 3, 4, 5].map((sets) => ({
    method: "volume", combinationRef: `test:${sets}`, hypothesisVersion: policy.quantitativeVersion,
    sets, workSeconds: 30, pauseSeconds: 120, transitionSeconds: 30, dose: resistance,
  }));
  context.facts.evidence.push(entry);
  const budget = resolveWeeklySportBudget(policy);
  const offers = () => prepareSportCandidates(policy, registry, context).options[0]?.relations[0].offers ?? [];
  assert.deepEqual(offers().map(({ sets }) => sets), [2, 3, 4]);
  assert.deepEqual(budget.patterns.find(({ id }) => id === needId).methods[0].band.sets, [2, 4]);
  context.facts.excludedIdentityIds.push(entry.candidate.identity.id);
  assert.deepEqual(offers(), []);
  for (const objective of ["hybrid", "running"]) {
    assert.equal(resolveSportPolicy({ ...request, objective }, matrix).reason, "UNSUPPORTED_OBJECTIVE");
  }
});

function countedDraft(policy, repetitions = 1) {
  const need = (needId) => ({ needId, stimulusId: policy.prescription.needs[needId].stimulusId });
  const candidate = { identity: { id: "fixture:identity", version: "1" },
    configuration: { id: "fixture:configuration", version: "1" } };
  const resistanceOffer = {
    candidate, familyId: "fixture:press", combinationRef: "fixture:shared", dose: resistance,
    contributions: [{ kind: "direct", region: "chest" }, { kind: "indirect", region: "triceps" }],
    sets: 2, workSeconds: 30, pauseSeconds: 150, transitionSeconds: 30,
  };
  const technicalOffer = {
    ...resistanceOffer, familyId: "fixture:trunk", combinationRef: "fixture:technical",
    dose: { method: "technical", discipline: "resistance" }, contributions: [{ kind: "functional", region: "trunk" }],
    pauseSeconds: 90,
  };
  const sessions = Array.from({ length: repetitions }, (_, index) => {
    const shared = compositionExercise(`press:${index}`, resistanceOffer, need("EMPUJE:strength"), [need("EMPUJE:volume")]);
    const technical = compositionExercise(`trunk:${index}`, technicalOffer, need("TRONCO:functional"));
    return {
      day: index + 1, preparationSeconds: 600, reserveSeconds: 300, maxSeconds: 3600,
      blocks: [straightCompositionBlock(shared, resistanceOffer), straightCompositionBlock(technical, technicalOffer)],
    };
  });
  return draftFor(policy.prescription, sessions);
}

test("F.2: las series compartidas se cargan una vez y los créditos no se convierten en dosis física", () => {
  const policy = resolved();
  const draft = countedDraft(policy);
  const validation = validateSportPrescription(policy.prescription, draft);
  assert.equal(validation.completeness.status, "INCOMPLETE");
  assert.equal(validation.weeks[0].budgets[0].total, 1320);
  const report = evaluateWeeklySportBudget(policy, draft, 1);
  assert.equal(report.status, "WITHIN_VOLUME_CEILINGS");
  assert.deepEqual(report.primaryRoleSets, { strength: 2, volume: 0 });
  assert.equal(report.resistanceSets, 2);
  assert.equal(report.technicalUnits, 2);
  assert.equal(report.credits.find(({ region }) => region === "chest").directSets, 2);
  assert.equal(report.credits.find(({ region }) => region === "triceps").indirectSets, 2);
  assert.equal(report.credits.find(({ region }) => region === "triceps").directSets, 0);
  assert.equal(report.credits.find(({ region }) => region === "trunk").functionalSets, 2);
  const [press, trunk] = draft.weeks[0].sessions[0].blocks;
  trunk.exercise.sets[0].id = press.exercise.sets[0].id;
  assert.equal(evaluateWeeklySportBudget(policy, draft, 1).status, "VOLUME_NOT_EVALUATED");
});

test("F.2: los topes detectan exceso aunque las sesiones quepan; la holgura no eleva los topes", () => {
  const policy = resolved({ phase: "entry" });
  const draft = countedDraft(policy, 5);
  const report = evaluateWeeklySportBudget(policy, draft, 1);
  assert.equal(report.status, "VOLUME_CEILING_EXCEEDED");
  assert.ok(report.violations.some(({ dimension, actual, max }) => dimension === "strength" && actual === 10 && max === 8));
  assert.ok(report.violations.some(({ dimension, actual, max }) => dimension === "direct:chest" && actual === 10 && max === 6));
  const equivalent = resolved({ phase: "entry", sessions: 6, minutes: 90 });
  assert.deepEqual(evaluateWeeklySportBudget(equivalent, draft, 1), report);
  draft.weeks[0].sessions[0].maxSeconds = 1200;
  assert.equal(evaluateWeeklySportBudget(policy, draft, 1).status, "VOLUME_NOT_EVALUATED");
});
