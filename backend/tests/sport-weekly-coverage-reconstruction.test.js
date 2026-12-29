import assert from "node:assert/strict";
import test from "node:test";
import { cuerpoGriegoD3 } from "../src/data/sport-preview-d3.js";
import { composeSyntheticWeeklyAssignment } from "../src/services/sport-weekly-assignment.domain.ts";
import { evaluateValidatedWeeklySportBudget } from "../src/services/sport-weekly-budget.domain.ts";
import { lowerBodyQualityScenarios } from "./fixtures/sport-weekly-quality.fixture.js";
import { evidenceFor } from "./fixtures/sport-policy-context.fixture.js";

const solve = composeSyntheticWeeklyAssignment;
const disputedRegions = new Map([
  ["leg-press-machine", "calves"],
  ["hip-thrust-barbell-bench", "hamstrings"],
]);
const complements = ["standing-calf-raise", "seated-leg-curl"];

function stripDisputedCredits(input) {
  const stripped = structuredClone(input);
  for (const item of stripped.inventory.occurrences) {
    const disputed = disputedRegions.get(item.candidate.configuration.id);
    item.contributions = item.contributions.filter(({ region }) => region !== disputed);
  }
  return stripped;
}

function reconstruct(stripped) {
  const input = structuredClone(stripped);
  const d3 = cuerpoGriegoD3();
  input.inventory.version = "fixture:F5.2";
  input.inventory.sourceRef = `${stripped.inventory.sourceRef}+${d3.inventory.sourceRef}`;
  input.recovery.version = "fixture:F5.2";
  input.recovery.sourceRef = `${stripped.recovery.sourceRef}+${d3.recovery.sourceRef}`;
  for (const configuration of complements) {
    const source = d3.context.facts.evidence.find(({ candidate }) => candidate.configuration.id === configuration);
    assert.ok(source);
    assert.equal(d3.context.facts.scope, "SYNTHETIC_ONLY");
    // Keep the entire D.3 dose; build new fixture-only facts scoped to F.4.2.
    const fact = evidenceFor(input.policy, input.context, source.scope.needId, configuration);
    assert.deepEqual(fact.candidate.configuration, source.candidate.configuration);
    fact.doses = structuredClone(source.doses);
    fact.evidence = fact.evidence.map((entry) => ({ ...entry, ref: `fixture:F5.2:${configuration}:${entry.requirementId}` }));
    input.context.facts.evidence.push(fact);
    const originals = d3.inventory.occurrences.filter(({ candidate }) => candidate.configuration.id === configuration);
    assert.equal(originals.length, 2);
    for (const [index, original] of originals.entries()) {
      input.inventory.occurrences.push({ ...structuredClone(original), candidate: fact.candidate });
      input.journeys[index === 0 ? 1 : 3].occurrenceIds.push(original.id);
    }
    input.recovery.rules.push(structuredClone(d3.recovery.rules.find(({ id }) => id === configuration)));
  }
  return input;
}

test("F.5.2: las tres variantes pierden 2 grupos y los recuperan con las ofertas sintéticas íntegras de D.3", () => {
  const d3 = cuerpoGriegoD3();
  for (const { name, input } of lowerBodyQualityScenarios()) {
    const snapshot = structuredClone(input);
    const baseline = solve(input);
    assert.equal(baseline.status, "FEASIBLE", name);
    const stripped = stripDisputedCredits(input);
    const uncovered = solve(stripped);
    assert.equal(uncovered.status, "PROVEN_INFEASIBLE", name);
    assert.deepEqual(uncovered.diagnostics.filter(({ code }) => code === "REQUIRED_CRITERION_UNMET")
      .map(({ ref, actual, expected }) => [ref, actual, expected]), [["group:calves", 0, 2], ["group:hamstrings", 0, 2]]);
    const rebuilt = reconstruct(stripped);
    const assigned = solve(rebuilt);
    assert.equal(assigned.status, "FEASIBLE", name);
    assert.equal(assigned.operationallyAuthorized || assigned.persistableAsPlan, false);
    assert.deepEqual(assigned.journeySchedule, baseline.journeySchedule);
    const { validation } = assigned;
    const week = validation.weeks[0];
    const required = validation.completeness.weeks[0].criteria.filter(({ importance }) => importance === "required");
    assert.ok(required.every(({ status }) => status === "SATISFIED"));
    assert.equal(required.filter(({ id, actual }) => id.startsWith("group:") && actual === 2).length, 10);
    assert.deepEqual(baseline.validation.weeks[0].workByMethod, { resistance: 16, technical: 4, running: 0 });
    assert.deepEqual(week.workByMethod, { resistance: 24, technical: 4, running: 0 });
    const volume = evaluateValidatedWeeklySportBudget(rebuilt.policy, validation, 1);
    assert.equal(volume.status, "WITHIN_VOLUME_CEILINGS");
    assert.deepEqual(volume.primaryRoleSets, { strength: 8, volume: 16 });
    assert.deepEqual(week.budgets.map(({ total }) => total), [1400, 2040, 1400, 2040]);
    assert.ok(week.budgets.every(({ total, max, fits }) => fits && total < max && max === 3600));
    assert.ok(assigned.recovery.every(({ status }) => status === "MET"));
    assert.deepEqual(assigned.recovery.filter(({ id }) => complements.includes(id)).map(({ gapSeconds }) => gapSeconds), [342000, 342000]);
    assert.deepEqual(assigned.score.details.complementaryDeficits, []);
    assert.deepEqual(assigned.score.details.continuityDeficits, []);
    for (const configuration of complements) {
      const { doses } = d3.context.facts.evidence.find(({ candidate }) => candidate.configuration.id === configuration);
      const [credit] = d3.inventory.occurrences.find(({ candidate }) => candidate.configuration.id === configuration).contributions;
      assert.deepEqual(week.volume.find(({ region }) => region === credit.region).directDays, [2, 6]);
      for (const session of assigned.draft.weeks[0].sessions) for (const block of session.blocks) {
        const { exercise } = block;
        if (exercise.occurrence.candidate.configuration.id !== configuration) continue;
        const offer = doses.find(({ combinationRef }) => combinationRef === exercise.occurrence.combinationRef);
        assert.deepEqual(exercise.load, offer.dose.load);
        assert.deepEqual(exercise.repetitions, offer.dose.repetitions);
        assert.deepEqual(exercise.targetRpe, offer.dose.targetRpe);
        assert.equal(block.betweenRoundsSeconds, offer.pauseSeconds);
        assert.equal(block.transitionAfterSeconds, offer.transitionSeconds);
        assert.deepEqual(exercise.sets.map(({ workSeconds }) => workSeconds), Array(offer.sets).fill(offer.workSeconds));
      }
    }
    // The preexisting blocks keep their order and full doses except the stripped credits.
    const originalSessions = structuredClone(baseline.draft.weeks[0].sessions);
    for (const [index, session] of originalSessions.entries()) {
      for (const { exercise } of session.blocks) {
        const disputed = disputedRegions.get(exercise.occurrence.candidate.configuration.id);
        exercise.contributions = exercise.contributions.filter(({ region }) => region !== disputed);
      }
      assert.deepEqual(assigned.draft.weeks[0].sessions[index].blocks.slice(0, session.blocks.length), session.blocks);
    }
    assert.deepEqual(input, snapshot);
  }
});

test("F.5.2: con las jornadas inferiores limitadas al tiempo original no se comprimen las pausas", () => {
  const { input } = lowerBodyQualityScenarios()[0];
  const rebuilt = reconstruct(stripDisputedCredits(input));
  for (const window of rebuilt.availability.windows.filter(({ day }) => day === 2 || day === 6)) {
    window.maxSeconds = 1590;
  }
  const result = solve(rebuilt);
  assert.equal(result.status, "PROVEN_INFEASIBLE");
  assert.ok(result.diagnostics.some(({ code }) => code === "TIME_BUDGET_EXCEEDED_OR_INVALID"));
  assert.equal(result.draft, undefined);
});
