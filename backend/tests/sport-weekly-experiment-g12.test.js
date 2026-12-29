import assert from "node:assert/strict";
import test from "node:test";
import { previewMatrix } from "../src/data/sport-preview-d3.js";
import { generateWeeklyExperimentG12, weeklyExperimentG12 } from "../src/data/sport-weekly-experiment-g1.ts";
import { resolveSportPolicy } from "../src/services/sport-policy-resolution.domain.ts";
import { composeSyntheticWeeklyAssignment } from "../src/services/sport-weekly-assignment.domain.ts";
import { resolveWeeklySportBudget } from "../src/services/sport-weekly-budget.domain.ts";

const matrix = previewMatrix();
const at60 = weeklyExperimentG12(matrix, 60);
const at90 = weeklyExperimentG12(matrix, 90);
const results = [60, 90].map((minutes) => generateWeeklyExperimentG12(matrix, minutes));

test("G.1.2: mismo presupuesto y ofertas; dos semanas con estímulos complementarios y deltoides completos", () => {
  assert.deepEqual(at60.space, at90.space);
  assert.deepEqual(at60.delivery, at90.delivery);
  assert.deepEqual(at60.context, at90.context);
  const budget = resolveWeeklySportBudget(at60.policy);
  assert.deepEqual(budget, resolveWeeklySportBudget(at90.policy));
  assert.deepEqual(budget.exploration.resistanceSets, [40, 62]);
  assert.equal(budget.exploration.lowerBounds, "REFERENCE_ONLY");
  assert.equal(resolveSportPolicy({
    objective: "cuerpo_griego", level: "intermediate", phase: "entry", profile: { kind: "neutral" },
    sessions: 4, minutes: 60, weeklyVolumePolicy: "g1.2",
  }, matrix).reason, "UNSUPPORTED_WEEKLY_VOLUME_POLICY");

  for (const [index, result] of results.entries()) {
    assert.equal(result.status, "FEASIBLE");
    assert.equal(result.operationallyAuthorized || result.persistableAsPlan, false);
    assert.equal(result.optimality, "NOT_PROVEN");
    assert.ok(result.budget.consumed <= result.budget.totalAttempts);
    const { inventory, assignment } = result.witness;
    const week = assignment.validation.weeks[0];
    assert.equal(assignment.validation.completeness.status, "COMPLETE");
    const groups = assignment.validation.completeness.weeks[0].criteria.filter(({ id }) => id.startsWith("group:"));
    assert.equal(groups.length, 10);
    assert.ok(groups.every(({ status, actual }) => status === "SATISFIED" && actual >= 2));
    for (const region of ["anterior-deltoid", "lateral-deltoid", "posterior-deltoid"]) {
      const { directSets, directDays } = week.volume.find((credit) => credit.region === region);
      assert.equal(directSets, 4);
      assert.deepEqual(directDays, [1, 4]);
    }
    assert.ok(week.budgets.every(({ fits }) => fits));
    assert.ok(week.budgets.reduce((sum, { total }) => sum + total, 0) > 8610);
    assert.equal(week.workByMethod.resistance, index === 0 ? 60 : 61);
    assert.equal(week.workByMethod.technical, 4);
    assert.equal(inventory.volume.primaryRoleSets.strength, 14 + index);
    assert.ok(assignment.recovery.every(({ gapSeconds, status }) => status === "MET" && gapSeconds >= 48 * 3600));
    assert.deepEqual(assignment.score.details.complementaryDeficits, []);
    assert.equal(new Set(week.occurrences.flatMap(({ setIds }) => setIds)).size, week.workByMethod.resistance + 4);

    const traces = new Map(inventory.traces.map(({ occurrenceId, primary }) => [occurrenceId, primary]));
    let pairs = 0;
    for (const session of assignment.draft.weeks[0].sessions) {
      const preparations = assignment.trace.preparations.filter(({ day }) => day === session.day);
      assert.equal(session.preparationSeconds, 240 + preparations.reduce((sum, { seconds }) => sum + seconds, 0));
      const firstNonStrength = session.blocks.findIndex((block) =>
        block.method === "superset" || traces.get(block.exercise.occurrence.id).role !== "strength");
      assert.deepEqual(new Set(preparations.map(({ id }) => id)),
        new Set(session.blocks.slice(0, firstNonStrength).map(({ exercise }) => exercise.occurrence.id)));
      for (const block of session.blocks) {
        const exercises = block.method === "straight" ? [block.exercise] : block.components;
        if (block.method === "superset") {
          pairs++;
          const pair = at60.delivery.pairs.find(({ evidenceRef }) => evidenceRef === block.compatibilityEvidenceRef);
          assert.deepEqual(exercises.map(({ occurrence: { id, combinationRef } }) => ({ id, combinationRef })), pair.components);
          assert.equal(block.betweenComponentsSeconds, 20);
        }
        for (const { occurrence, sets } of exercises) {
          const { offer } = traces.get(occurrence.id);
          assert.equal(occurrence.combinationRef, offer.combinationRef);
          assert.equal(block.betweenRoundsSeconds, offer.pauseSeconds);
          assert.equal(block.transitionAfterSeconds, offer.transitionSeconds);
          assert.equal(sets.length, offer.sets);
          assert.ok(sets.every(({ workSeconds }) => workSeconds === offer.workSeconds));
        }
      }
    }
    assert.equal(pairs, 4);
  }
});

test("G.1.2: la semana larga cierra el déficit marginal de remo y su inventario no cabe en 60", () => {
  const [short, long] = results.map(({ witness }) => witness);
  const deficits = (witness) => witness.inventory.volume.preferences.filter(({ shortfall }) => shortfall);
  assert.deepEqual(deficits(short), [{ region: "upper-back", priority: null, shortfall: 1 }]);
  assert.deepEqual(deficits(long), []);
  const selectedRef = (witness, id) => witness.inventory.traces.find(({ occurrenceId }) => occurrenceId === id)
    .primary.offer.combinationRef;
  assert.deepEqual(short.inventory.occurrences.map(({ id }) => id), long.inventory.occurrences.map(({ id }) => id));
  assert.deepEqual(long.inventory.occurrences.filter(({ id }) => selectedRef(long, id) !== selectedRef(short, id))
    .map(({ id }) => id), ["seated-row-low-cable:1"]);
  const torso = long.assignment.draft.weeks[0].sessions.filter(({ day }) => day === 1 || day === 4);
  const restrictions = new Map(at60.allowedWindows.map(({ occurrenceId, windowIds }) => [occurrenceId, windowIds]));
  // Every block and its specific preparation are restricted to these two windows. Reordering
  // cannot change the summed time (both windows must be used to satisfy frequency).
  for (const { blocks } of torso) {
    for (const block of blocks) {
      const exercises = block.method === "straight" ? [block.exercise] : block.components;
      assert.ok(exercises.every(({ occurrence }) => restrictions.get(occurrence.id).join() === "d1,d4"));
    }
  }
  const upperSeconds = long.assignment.validation.weeks[0].budgets.filter(({ day }) => day === 1 || day === 4)
    .reduce((sum, { total }) => sum + total, 0);
  assert.equal(upperSeconds, 7250);
  assert.ok(upperSeconds > 2 * 3600);
});

test("G.1.2: no aplica una pareja obsoleta ni recorta la pausa de sus componentes", () => {
  const { inventory, assignment } = results[1].witness;
  const windows = new Map(assignment.allocation.map(({ occurrenceId, windowId }) => [occurrenceId, windowId]));
  const pinned = { ...inventory, occurrences: inventory.occurrences.map((item) => ({
    ...item, allowedWindowIds: [windows.get(item.id)],
  })) };
  const restrict = (pairs, snapshotRef = at90.delivery.snapshotRef) => composeSyntheticWeeklyAssignment({
    ...at90, inventory: pinned, maxAttempts: 100, delivery: { ...at90.delivery, pairs, snapshotRef },
  });
  const [first, ...others] = at90.delivery.pairs;
  assert.equal(restrict(at90.delivery.pairs, "obsolete").status, "INVALID_INPUT");
  const shortened = restrict([{ ...first, betweenRoundsSeconds: 90 }, ...others]);
  assert.ok(shortened.diagnostics.some(({ code }) => code === "INCOMPATIBLE_SUPERSET_DOSE"));
  const [anchor, partner] = first.components;
  const unmatched = restrict([{ ...first, components: [{ ...anchor, combinationRef: "not-selected" }, partner] }, ...others]);
  assert.equal(unmatched.status, "FEASIBLE");
  assert.equal(unmatched.draft.weeks[0].sessions.flatMap(({ blocks }) => blocks)
    .filter(({ method }) => method === "superset").length, 3);
});
