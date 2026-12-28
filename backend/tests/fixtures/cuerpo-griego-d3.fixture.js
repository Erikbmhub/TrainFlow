import assert from "node:assert/strict";
import { composeSyntheticWeeklyAssignment } from "../../src/services/sport-weekly-assignment.domain.ts";
import { regionalReviewDefinitions } from "../../src/data/catalog-v2/regional-review-definitions.ts";
import { registry } from "./catalog-v2-documentary.fixture.js";
import { contextFor, evidenceFor, resolved } from "./sport-policy-context.fixture.js";

// Configurations and regional projections checked in D.2. All dosages,
// credits and contextual confirmations below belong only to this fixture.
const rows = [
  // Configuration, needs, area, simulated volume load (kg), basis, optional force load.
  ["bench-press-barbell-flat", "EMPUJE:strength", "EMPUJE:volume", "upper", 45, "external_total", 50],
  ["seated-row-low-cable", "TRACCION:strength", "TRACCION:volume", "upper", 30, "machine_reading", 35],
  ["lat-pulldown-wide-grip", "TRACCION:volume", "TRACCION:volume", "upper", 30, "machine_reading"],
  ["seated-dumbbell-press", "EMPUJE:volume", "EMPUJE:volume", "upper", 10, "per_implement"],
  ["low-cable-biceps-curl", "BRAZOS_COMPLEMENTO:volume", "BRAZOS_COMPLEMENTO:volume", "upper", 12, "machine_reading"],
  ["cable-triceps-pushdown", "BRAZOS_COMPLEMENTO:volume", "BRAZOS_COMPLEMENTO:volume", "upper", 15, "machine_reading"],
  ["cable-pallof-press", "TRONCO:functional", "TRONCO:functional", "upper"],
  ["leg-press-machine", "RODILLA:volume", "RODILLA:volume", "lower", 65, "machine_reading"],
  ["hip-thrust-barbell-bench", "POSTERIOR:volume", "POSTERIOR:volume", "lower", 40, "external_total"],
  ["seated-leg-curl", "PIERNA_COMPLEMENTO:volume", "PIERNA_COMPLEMENTO:volume", "lower", 25, "machine_reading"],
  ["standing-calf-raise", "PIERNA_COMPLEMENTO:volume", "PIERNA_COMPLEMENTO:volume", "lower", 25, "machine_reading"],
];

export function cuerpoGriegoD3() {
  const policy = resolved({ minutes: 60 });
  const context = contextFor(policy);
  const selected = registry.proposals.filter(({ configuration }) =>
    rows.some(([id]) => id === configuration.id));
  assert.equal(selected.length, rows.length);
  const snapshot = context.validity.snapshot;
  snapshot.snapshotRef = "fixture:d3:closed-v1";
  snapshot.scope.contextRef = "fixture:d3:fictional-gym-and-lifter";
  snapshot.catalogRevision = "documentary:D2:C3.4-7";
  snapshot.equipmentRevision = "fixture:d3:equipment";
  snapshot.evidenceRevision = "fixture:d3:assumptions";
  context.current = structuredClone(snapshot);
  context.facts.snapshotRef = snapshot.snapshotRef;
  context.facts.equipment = [...new Set(selected.flatMap(({ equipment }) => equipment))];
  context.facts.identityVersions = Object.fromEntries(selected.map(({ identityId }) => [identityId, "fixture:d3:identity-v1"]));

  // Relative local week, no real booking. All listed equipment is assumed
  // available in every window. Area windows model the test's availability.
  const windows = [1, 2, 4, 6].map((day) => ({
    id: `d${day}`, day, startsAtSeconds: (day - 1) * 86400 + 18 * 3600,
    maxSeconds: 3600, preparationSeconds: 600, reserveSeconds: 300,
  }));
  const inventory = {
    scope: "SYNTHETIC_ONLY", snapshotRef: snapshot.snapshotRef,
    version: "fixture:d3:v1", sourceRef: "fixture:d3:D2-projections-and-C3.8.3-bands", occurrences: [],
  };
  const rules = [];
  for (const [configuration, firstNeed, secondNeed, area, kg, basis, forceKg] of rows) {
    const proposal = selected.find(({ configuration: entry }) => entry.id === configuration);
    const mapping = regionalReviewDefinitions.find((entry) => entry.configurationId === configuration
      && entry.configurationVersion === proposal.configuration.version);
    assert.ok(mapping, `Sin proyección regional D.2: ${configuration}`);
    const ids = [`${configuration}:1`, `${configuration}:2`];
    for (const [index, needId] of [firstNeed, secondNeed].entries()) {
      const id = ids[index];
      const role = policy.prescription.needs[needId].role;
      const technical = role === "functional";
      const force = role === "strength";
      const reps = force ? 6 : 10;
      const offer = {
        combinationRef: `fixture:d3:${id}`, method: force ? "force" : role, sets: 2,
        workSeconds: 30, pauseSeconds: technical ? 75 : force ? 180 : 120, transitionSeconds: 45,
        dose: technical ? { method: "technical", discipline: "resistance" } : {
          method: "resistance", repetitions: { min: reps, max: reps },
          load: { unit: "kg", value: force ? forceKg : kg, basis }, targetRpe: { scale: "rir_rpe", value: 7 },
        },
      };
      const fact = evidenceFor(policy, context, needId, configuration, offer);
      fact.evidence = fact.evidence.map((entry) => ({ ...entry, ref: `fixture:d3:${configuration}:${needId}:${entry.source}` }));
      const prior = context.facts.evidence.find((entry) => entry.scope.needId === needId
        && entry.candidate.configuration.id === configuration);
      if (prior) prior.doses.push(...fact.doses);
      else context.facts.evidence.push(fact);
      inventory.occurrences.push({
        id, needId, candidate: fact.candidate, combinationRef: offer.combinationRef,
        contributions: [{ region: mapping.region, kind: technical ? "functional" : "direct",
          evidenceRef: `fixture:d3:projection:${configuration}:${mapping.region}` }],
        allowedWindowIds: area === "lower" ? ["d2", "d6"] : force ? ["d1"] : ["d1", "d4"],
      });
    }
    rules.push({
      id: configuration, evidenceRef: "fixture:d3:repeat-separation-only", minGapSeconds: 48 * 3600,
      first: { kind: "occurrence", id: ids[0] }, second: { kind: "occurrence", id: ids[1] },
    });
  }
  const functional = "cable-pallof-press";
  rules.push({
    id: "previous-lower", evidenceRef: "fixture:d3:boundary-example", minGapSeconds: 48 * 3600,
    first: { kind: "previous" }, second: { kind: "occurrence", id: "leg-press-machine:1" },
  }, {
    id: "next-upper", evidenceRef: "fixture:d3:boundary-example", minGapSeconds: 48 * 3600,
    first: { kind: "occurrence", id: "bench-press-barbell-flat:2" }, second: { kind: "next" },
  });
  return {
    policy, context, registry, inventory, availability: { status: "CONFIRMED", windows },
    recovery: { version: "fixture:d3:v1", sourceRef: "fixture:d3:synthetic-rest-assumptions",
      previous: { status: "CONFIRMED", startsAtSeconds: -30 * 3600, endsAtSeconds: -29 * 3600 },
      next: { status: "CONFIRMED", startsAtSeconds: 186 * 3600, endsAtSeconds: 187 * 3600 }, rules },
    optimization: {
      version: "c3-synthetic-lexicographic-v1", sourceRef: "fixture:d3",
      complementarities: [
        { id: "strength-function", evidenceRef: "fixture:d3:mixed-roles", first: "bench-press-barbell-flat:1",
          second: `${functional}:1`, placement: "same_session" },
        { id: "volume-function", evidenceRef: "fixture:d3:mixed-roles", first: "bench-press-barbell-flat:2",
          second: `${functional}:2`, placement: "same_session" },
      ],
      continuity: [],
    },
    maxAttempts: 30000,
  };
}

if (import.meta.main) {
  const result = composeSyntheticWeeklyAssignment(cuerpoGriegoD3());
  if (result.status !== "FEASIBLE") {
    console.log(JSON.stringify(result, null, 2));
    process.exitCode = 1;
  } else {
    const week = result.validation.weeks[0];
    for (const { journeyId, day } of result.journeySchedule) {
      const session = result.draft.weeks[0].sessions.find((entry) => entry.day === day);
      console.log(`${journeyId}: ${week.budgets.find((entry) => entry.day === day).total} s`);
      for (const { exercise, betweenRoundsSeconds } of session.blocks) {
        const detail = exercise.method === "technical" ? "técnico, sin RPE ni reps" :
          `${exercise.repetitions.min} reps, RPE ${exercise.targetRpe.value}, ${exercise.load.value} kg (${exercise.load.basis})`;
        console.log(`  ${exercise.occurrence.id}: ${exercise.sets.length} × ${exercise.sets[0].workSeconds} s, ${detail}, pausa ${betweenRoundsSeconds} s`);
      }
    }
    console.log(JSON.stringify({
      status: result.status, optimality: result.optimality, attempts: result.attempts,
      operationallyAuthorized: result.operationallyAuthorized, persistableAsPlan: result.persistableAsPlan,
      work: week.workByMethod, score: result.score.details,
      required: result.validation.completeness.weeks[0].criteria.filter(({ importance }) => importance === "required"),
    }, null, 2));
  }
}
