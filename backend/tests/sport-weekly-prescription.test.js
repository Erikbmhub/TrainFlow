import assert from "node:assert/strict";
import test from "node:test";
import { preparePrescriptionAlternatives } from "../src/services/sport-prescription-alternatives.domain.ts";
import { composeSyntheticWeeklyPrescription } from "../src/services/sport-weekly-prescription.domain.ts";
import { weeklyInventoryFixture } from "./fixtures/sport-weekly-inventory.fixture.js";

const compose = composeSyntheticWeeklyPrescription;

function scenario({ sessions = 4, minutes = 60, fallback = false } = {}) {
  const { policy, registry, context, availability, recovery, inventory } = weeklyInventoryFixture({ sessions, minutes });
  const force = context.facts.evidence.find(({ scope }) => scope.needId === "EMPUJE:strength");
  const volume = context.facts.evidence.find(({ scope }) => scope.needId === "EMPUJE:volume");
  const primary = force.doses[0];
  if (fallback) {
    force.doses[0] = { ...primary, workSeconds: 45 };
    force.doses.push({ ...primary, combinationRef: "fixture:Z-fast" });
    availability.windows[0].maxSeconds = 1150;
  }
  volume.doses.push(...force.doses.map((dose) => ({ ...dose, method: "volume" })));
  const { alternatives } = preparePrescriptionAlternatives(policy, registry, context);
  const find = (needId, combinationRef) => alternatives.find((entry) =>
    entry.needId === needId && entry.offer.combinationRef === combinationRef);
  const opportunities = inventory.occurrences.map(({ id, needId, combinationRef, contributions }) => {
    const option = (ref) => ({
      primaryId: find(needId, ref).id, targetEffortRef: `fixture:effort:${id}:${ref}`,
      contributions: id === "U1" ? [...contributions, { region: "biceps", kind: "indirect", evidenceRef: "fixture:secondary" }]
        : contributions,
      ...(id === "U1" && { sharedIds: [find("EMPUJE:volume", ref).id], sharedEvidenceRef: `fixture:shared:${ref}` }),
    });
    return { id, options: [option(combinationRef), ...(id === "U1" && fallback ? [option("fixture:Z-fast")] : [])] };
  });
  recovery.rules = [{
    id: "lower-gap", evidenceRef: "fixture:lower-recovery", minGapSeconds: 86400,
    first: { kind: "occurrence", id: "L1" }, second: { kind: "occurrence", id: "L2" },
  }];
  return {
    policy, registry, context, availability, recovery,
    space: { scope: "SYNTHETIC_ONLY", snapshotRef: context.facts.snapshotRef, sourceRef: "fixture:F4.1",
      completeness: "CLOSED", opportunities, maxAttempts: 10000 },
    limits: { totalAttempts: 50000, assignmentAttemptsPerInventory: 12000 },
    ...(fallback && { allowedWindows: [{ occurrenceId: "U1", windowIds: ["d1"] }] }),
  };
}

test("F.4.1: matriz 3–6 × 60/90 conserva inventario, tuplas, jornadas y holgura", () => {
  let baseline;
  for (const sessions of [3, 4, 5, 6]) {
    for (const minutes of [60, 90]) {
      const input = scenario({ sessions, minutes });
      const result = compose(input);
      assert.equal(result.status, "FEASIBLE", `${sessions} × ${minutes}: ${JSON.stringify(result.evaluated)}`);
      const { inventory, assignment } = result.witness;
      baseline ??= inventory;
      assert.deepEqual(inventory, baseline);
      assert.equal(result.optimality, "NOT_PROVEN");
      assert.deepEqual(assignment.journeys.map(({ id }) => id), Array.from({ length: sessions }, (_, i) => `A${i + 1}`));
      const week = assignment.validation.weeks[0];
      assert.ok(week.budgets.every(({ total, max, fits }) => fits && total < max && max === minutes * 60));
      assert.equal(week.budgets.reduce((sum, { physicalSets }) => sum + physicalSets, 0), 18);
      assert.equal(inventory.volume.resistanceSets, 16);
      assert.equal(inventory.volume.technicalUnits, 2);
      assert.ok(assignment.validation.completeness.weeks[0].criteria
        .filter(({ importance }) => importance === "required").every(({ status }) => status === "SATISFIED"));
      assert.equal(assignment.recovery.find(({ id }) => id === "lower-gap").status, "MET");
      const blocks = assignment.draft.weeks[0].sessions.flatMap(({ blocks }) => blocks);
      for (const { occurrenceId, primary } of inventory.traces) {
        const block = blocks.find(({ exercise }) => exercise.occurrence.id === occurrenceId);
        assert.equal(block.betweenRoundsSeconds, primary.offer.pauseSeconds);
        assert.equal(block.transitionAfterSeconds, primary.offer.transitionSeconds);
        assert.equal(block.exercise.sets.length, primary.offer.sets);
        assert.ok(block.exercise.sets.every(({ workSeconds }) => workSeconds === primary.offer.workSeconds));
      }
      const shared = week.occurrences.find(({ occurrence }) => occurrence.id === "U1");
      assert.equal(shared.needs.length, 2);
      assert.equal(shared.setIds.length, 2);
      assert.equal(week.volume.find(({ region }) => region === "biceps").indirectSets, 2);
      assert.ok(result.budget.consumed <= input.limits.totalAttempts);
    }
  }
});

test("F.4.1: tras un inventario no distribuible utiliza una alternativa equivalente de la cartera", () => {
  const input = scenario({ fallback: true });
  const result = compose(input);
  assert.equal(result.status, "FEASIBLE");
  assert.equal(result.evaluated[0].status, "PROVEN_INFEASIBLE");
  assert.ok(result.evaluated[0].diagnostics.some(({ code }) => code === "TIME_BUDGET_EXCEEDED_OR_INVALID"));
  const { inventory, assignment } = result.witness;
  assert.ok(inventory.occurrences.some(({ combinationRef }) => combinationRef === "fixture:Z-fast"));
  assert.equal(assignment.validation.weeks[0].budgets.find(({ day }) => day === 1).total, 1150);
  assert.equal(inventory.volume.resistanceSets, 16);
  const shuffled = structuredClone(input);
  shuffled.availability.windows.reverse();
  shuffled.space.opportunities.reverse();
  shuffled.space.opportunities.forEach(({ options }) => options.reverse());
  shuffled.context.facts.evidence.reverse();
  assert.deepEqual(compose(shuffled), result);
});

test("F.4.1: inventarios factibles sin distribución no implican inviabilidad si el espacio es parcial", () => {
  const input = scenario();
  input.availability.windows = input.availability.windows.slice(0, 3);
  const closed = compose(input);
  assert.equal(closed.status, "PROVEN_INFEASIBLE");
  assert.equal(closed.inventoryStatus, "FEASIBLE_INVENTORY");
  assert.equal(closed.distribution, "NOT_ACCREDITED");
  assert.equal(closed.unevaluated, 0);
  assert.ok(closed.evaluated.every(({ diagnostics }) => diagnostics.some(({ code }) => code === "INSUFFICIENT_AVAILABLE_DAYS")));
  const interrupted = compose({ ...input, space: { ...input.space, maxAttempts: input.space.opportunities.length } });
  assert.equal(interrupted.status, "SEARCH_INCONCLUSIVE");
  assert.equal(interrupted.inventoryStatus, "FEASIBLE_INVENTORY");
  input.space.completeness = "PARTIAL";
  assert.equal(compose(input).status, "INSUFFICIENT_CONTEXT");
});

test("F.4.1: un tope global se comparte y distingue cortes con y sin testigo", () => {
  const input = scenario();
  const first = compose(input);
  const cost = first.budget.consumed;
  const limited = compose({ ...input, optimizeWithinInventory: true,
    limits: { ...input.limits, totalAttempts: cost } });
  assert.equal(limited.status, "FEASIBLE");
  assert.equal(limited.searchLimited, true);
  assert.equal(limited.witness.assignment.optimality, "SEARCH_LIMITED");
  assert.equal(limited.optimality, "NOT_PROVEN");
  assert.equal(limited.budget.consumed, cost);
  const noWitness = compose({ ...input, limits: { ...input.limits, totalAttempts: cost - 1 } });
  assert.equal(noWitness.status, "SEARCH_INCONCLUSIVE");
  assert.equal(noWitness.inventoryStatus, "FEASIBLE_INVENTORY");
  assert.equal(noWitness.budget.consumed, cost - 1);
  const noInventory = compose({ ...input, limits: { ...input.limits, totalAttempts: 0 } });
  assert.equal(noInventory.status, "SEARCH_INCONCLUSIVE");
  assert.equal(noInventory.inventoryStatus, "SEARCH_INCONCLUSIVE");
  assert.equal(noInventory.budget.consumed, 0);
});

test("F.4.1: valida la agenda y no reemplaza recuperación o vigencia ausentes", () => {
  const input = scenario();
  assert.equal(compose({ ...input, allowedWindows: [{ occurrenceId: "typo", windowIds: ["d1"] }] }).status, "INVALID_INPUT");
  const unknown = compose({ ...input, availability: { status: "UNKNOWN" } });
  assert.equal(unknown.status, "INSUFFICIENT_CONTEXT");
  assert.equal(unknown.inventoryStatus, "FEASIBLE_INVENTORY");
  assert.equal(unknown.budget.assignmentCalls, 0);
  assert.equal(compose({ ...input, recovery: null }).status, "INSUFFICIENT_CONTEXT");
  input.context.current.evidenceRevision = "stale";
  const stale = compose(input);
  assert.equal(stale.status, "INSUFFICIENT_CONTEXT");
  assert.equal(stale.evaluated.length, 0);
});

test("F.4.1: el veto de recuperación de un par presente bloquea toda distribución", () => {
  const input = scenario({ sessions: 3 });
  input.availability.windows = input.availability.windows.slice(0, 3);
  input.recovery.rules[0].minGapSeconds = 7 * 86400;
  const blocked = compose(input);
  assert.equal(blocked.status, "PROVEN_INFEASIBLE");
  assert.equal(blocked.inventoryStatus, "FEASIBLE_INVENTORY");
  assert.ok(blocked.evaluated.every(({ diagnostics }) =>
    diagnostics.some(({ code, ref }) => code === "RECOVERY_VETO" && ref === "lower-gap")));
});
