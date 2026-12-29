import assert from "node:assert/strict";
import test from "node:test";
import { previewMatrix } from "../src/data/sport-preview-d3.js";
import { generateWeeklyExperimentG1, weeklyExperimentG1 } from "../src/data/sport-weekly-experiment-g1.ts";
import { composeSyntheticWeeklyPrescription } from "../src/services/sport-weekly-prescription.domain.ts";
import { resolveWeeklySportBudget } from "../src/services/sport-weekly-budget.domain.ts";

test("G.1.1: el techo de 90 min cambia la holgura y las ventanas de recuperación, no la dosis", () => {
  const matrix = previewMatrix();
  const short = weeklyExperimentG1(matrix, 60);
  const long = weeklyExperimentG1(matrix, 90);
  assert.deepEqual(short.space, long.space);
  assert.deepEqual(short.context, long.context);
  assert.deepEqual(resolveWeeklySportBudget(short.policy), resolveWeeklySportBudget(long.policy));
  const a = composeSyntheticWeeklyPrescription(short);
  const b = composeSyntheticWeeklyPrescription(long);
  assert.equal(a.status, "FEASIBLE");
  assert.equal(b.status, "FEASIBLE");
  assert.deepEqual(a.witness.inventory, b.witness.inventory);
  const { assignment: at60 } = a.witness;
  const { assignment: at90 } = b.witness;
  assert.deepEqual(at60.journeySchedule, at90.journeySchedule);
  assert.deepEqual(at60.draft.weeks[0].sessions.map(({ blocks }) => blocks),
    at90.draft.weeks[0].sessions.map(({ blocks }) => blocks));
  const maxes = ({ validation }) => validation.weeks[0].budgets.map(({ max }) => max);
  const measured = ({ validation }) => validation.weeks[0].budgets.map(({ max, ...rest }) => rest);
  assert.deepEqual(maxes(at60), Array(4).fill(3600));
  assert.deepEqual(maxes(at90), Array(4).fill(5400));
  assert.deepEqual(measured(at60), measured(at90));
  assert.deepEqual(at60.validation.completeness.weeks[0].criteria.filter(({ id }) => id.startsWith("group:")),
    at90.validation.completeness.weeks[0].criteria.filter(({ id }) => id.startsWith("group:")));
  assert.equal(at90.validation.completeness.status, "COMPLETE");
  assert.deepEqual(at90.score.details.complementaryDeficits, []);
  assert.deepEqual(at90.recovery, at60.recovery.map((rule) => ({ ...rule, gapSeconds: rule.gapSeconds - 1800 })));
  assert.ok(at90.recovery.every(({ status }) => status === "MET"));
});

test("G.1: el único motor genera cuatro jornadas trazables y conserva cobertura, recuperación y dosis", () => {
  const matrix = previewMatrix();
  const result = generateWeeklyExperimentG1(matrix);
  assert.equal(result.status, "FEASIBLE");
  assert.equal(result.operationallyAuthorized || result.persistableAsPlan, false);
  assert.equal(result.optimality, "NOT_PROVEN");
  assert.equal(result.inventorySearch, "EXHAUSTED");
  assert.ok(result.candidates > 1);
  assert.ok(result.budget.consumed <= result.budget.totalAttempts);
  const { inventory, assignment } = result.witness;
  assert.deepEqual(assignment.journeySchedule.map(({ journeyId, day }) => [journeyId, day]),
    [["A1", 1], ["A2", 2], ["A3", 4], ["A4", 6]]);
  const week = assignment.validation.weeks[0];
  assert.deepEqual(week.budgets.map(({ total, max, fits }) => [total, max, fits]),
    [2670, 1830, 2250, 1860].map((total) => [total, 3600, true]));
  const required = assignment.validation.completeness.weeks[0].criteria.filter(({ importance }) => importance === "required");
  assert.ok(required.every(({ status }) => status === "SATISFIED"));
  assert.equal(required.filter(({ id, actual }) => id.startsWith("group:") && actual === 2).length, 10);
  assert.deepEqual(inventory.volume.primaryRoleSets, { strength: 12, volume: 28 });
  assert.deepEqual(week.workByMethod, { resistance: 40, technical: 2, running: 0 });
  assert.equal(new Set(week.occurrences.flatMap(({ setIds }) => setIds)).size, 42);
  for (const [region, configuration] of [["calves", "standing-calf-raise"], ["hamstrings", "seated-leg-curl"]]) {
    const sources = week.occurrences.filter(({ contributions }) => contributions.some((credit) => credit.region === region));
    assert.deepEqual(sources.map(({ day }) => day), [2, 6]);
    assert.ok(sources.every(({ occurrence }) => occurrence.candidate.configuration.id === configuration));
  }
  const shared = week.occurrences.find(({ occurrence }) => occurrence.id === "hip-thrust-barbell-bench:1");
  assert.equal(shared.needs.length, 2);
  assert.equal(shared.setIds.length, 2);
  assert.deepEqual(assignment.score.details.complementaryDeficits, []);
  assert.equal(assignment.recovery.length, 10);
  assert.ok(assignment.recovery.every(({ status }) => status === "MET"));
  assert.ok(result.rejectedInventoryBranches.includes("VOLUME_CEILING_EXCEEDED"));
  for (const { occurrenceId, primary } of inventory.traces) {
    const block = assignment.draft.weeks[0].sessions.flatMap(({ blocks }) => blocks)
      .find(({ exercise }) => exercise.occurrence.id === occurrenceId);
    assert.equal(block.betweenRoundsSeconds, primary.offer.pauseSeconds);
    assert.equal(block.transitionAfterSeconds, primary.offer.transitionSeconds);
    assert.deepEqual(block.exercise.sets.map(({ workSeconds }) => workSeconds), Array(primary.offer.sets).fill(primary.offer.workSeconds));
    assert.ok(primary.trace.rationale.directEvidence.length);
  }
  const input = weeklyExperimentG1(matrix);
  const equivalent = { ...input, space: { ...input.space, opportunities: [...input.space.opportunities].reverse()
    .map((item) => ({ ...item, options: [...item.options].reverse() })) } };
  assert.deepEqual(composeSyntheticWeeklyPrescription(equivalent), result);
});

test("G.1: el selector cambia el inventario cuando una alternativa deja de estar disponible", () => {
  const input = weeklyExperimentG1(previewMatrix());
  const opportunities = input.space.opportunities.map((item) => item.id === "lat-pulldown-wide-grip:1"
    ? { ...item, options: item.options.filter(({ primaryId }) => JSON.parse(primaryId)[1] === "TRACCION:volume") }
    : item);
  const result = composeSyntheticWeeklyPrescription({ ...input, space: { ...input.space, opportunities } });
  assert.equal(result.status, "FEASIBLE");
  for (const [suffix, role] of [[1, "volume"], [2, "strength"]]) {
    const trace = result.witness.inventory.traces.find(({ occurrenceId }) => occurrenceId === `lat-pulldown-wide-grip:${suffix}`);
    assert.equal(trace.primary.role, role);
  }
});

test("G.1: agenda incompatible y presupuesto agotado no generan jornadas ficticias", () => {
  const input = weeklyExperimentG1(previewMatrix());
  const blocked = composeSyntheticWeeklyPrescription({
    ...input,
    availability: { status: "CONFIRMED", windows: input.availability.windows.filter(({ day }) => day !== 6) },
    allowedWindows: input.allowedWindows.map(({ occurrenceId, windowIds }) => ({
      occurrenceId, windowIds: windowIds.filter((id) => id !== "d6"),
    })),
  });
  assert.equal(blocked.status, "PROVEN_INFEASIBLE");
  assert.ok(blocked.evaluated.every(({ diagnostics }) => diagnostics.some(({ code }) => code === "INSUFFICIENT_AVAILABLE_DAYS")));
  const limited = composeSyntheticWeeklyPrescription({ ...input, limits: { ...input.limits, totalAttempts: 0 } });
  assert.equal(limited.status, "SEARCH_INCONCLUSIVE");
  for (const result of [blocked, limited]) assert.equal(result.witness, undefined);
});
