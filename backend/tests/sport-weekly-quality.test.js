import assert from "node:assert/strict";
import test from "node:test";
import { compareLowerBodyQuality } from "./fixtures/sport-weekly-quality.fixture.js";

test("F.4.2: dos énfasis de orden y una repetición preservan dosis y criterios aprobados", () => {
  const comparisons = compareLowerBodyQuality();
  const reference = comparisons[0];
  const blocksByOccurrence = ({ draft }) => draft.weeks[0].sessions.flatMap(({ blocks }) => blocks)
    .sort((a, b) => a.exercise.occurrence.id.localeCompare(b.exercise.occurrence.id));
  for (const { assignment, volume, orderAssessment } of comparisons) {
    assert.deepEqual(volume, reference.volume);
    assert.equal(volume.status, "WITHIN_VOLUME_CEILINGS");
    assert.deepEqual(blocksByOccurrence(assignment), blocksByOccurrence(reference.assignment));
    assert.deepEqual(assignment.trace.offers, reference.assignment.trace.offers);
    assert.deepEqual(assignment.journeySchedule, reference.assignment.journeySchedule);
    assert.deepEqual(assignment.score.priorities, reference.assignment.score.priorities);
    assert.equal(orderAssessment, "OBSERVED_ONLY");
    assert.ok(assignment.recovery.every(({ status }) => status === "MET"));
    assert.equal(assignment.score.details.complementaryDeficits.length, 0);
    assert.equal(assignment.score.details.continuityDeficits.length, 0);
    assert.equal(assignment.preferenceUncertainty.continuity.length, 0);
    const required = assignment.validation.completeness.weeks[0].criteria.filter(({ importance }) => importance === "required");
    assert.ok(required.every(({ status }) => status === "SATISFIED"));
    assert.equal(required.filter(({ id, actual }) => id.startsWith("group:") && actual === 2).length, 10);
    assert.ok(assignment.validation.weeks[0].budgets.every(({ total, max, fits }) => fits && total < max && max === 3600));
  }
  assert.deepEqual(comparisons.map(({ assignment }) => [1, 3].map((i) => assignment.journeys[i].occurrenceIds[0])),
    [["L1", "P2"], ["P1", "L2"], ["L1", "L2"]]);
  // The repeated variant preserves the same exact configurations, pauses and comparison anchors.
  const repeated = comparisons[2].assignment;
  const lower = [1, 3].map((index) => repeated.draft.weeks[0].sessions[index].blocks.slice(0, 2)
    .map(({ exercise, betweenRoundsSeconds }) => [exercise.occurrence.candidate, exercise.repetitions,
      exercise.load, exercise.sets.length, betweenRoundsSeconds]));
  assert.deepEqual(lower[0], lower[1]);
});
