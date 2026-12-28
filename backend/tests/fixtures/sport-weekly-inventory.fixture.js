import { registry } from "./catalog-v2-documentary.fixture.js";
import { contextFor, evidenceFor, resolved } from "./sport-policy-context.fixture.js";

const inventoryRows = [
  ["U1", "EMPUJE:strength", "bench-press-barbell-flat", "chest", "anterior-deltoid", "triceps"],
  ["U2", "EMPUJE:volume", "bench-press-barbell-flat", "chest", "lateral-deltoid", "triceps"],
  ["T1", "TRACCION:strength", "seated-row-low-cable", "lats", "upper-back", "biceps"],
  ["T2", "TRACCION:volume", "seated-row-low-cable", "lats", "upper-back", "biceps"],
  ["L1", "RODILLA:volume", "leg-press-machine", "quadriceps", "calves"],
  ["L2", "RODILLA:volume", "leg-press-machine", "quadriceps", "calves"],
  ["P1", "POSTERIOR:volume", "hip-thrust-barbell-bench", "hamstrings", "glutes"],
  ["P2", "POSTERIOR:volume", "hip-thrust-barbell-bench", "hamstrings", "glutes"],
  ["F1", "TRONCO:functional", "cable-pallof-press", "trunk"],
  ["F2", "TRONCO:functional", "cable-pallof-press", "trunk"],
];

export function weeklyInventoryFixture(overrides = {}) {
  const policy = resolved(overrides);
  const context = contextFor(policy);
  const windows = [1, 2, 3, 4, 5, 6].map((day) => ({
    id: `d${day}`, day, startsAtSeconds: day * 86400,
    maxSeconds: 5400, preparationSeconds: 600, reserveSeconds: 300,
  }));
  const inventory = {
    scope: "SYNTHETIC_ONLY", snapshotRef: context.facts.snapshotRef, version: "c2-fixture-1",
    sourceRef: "fixture:c1.1-inventario", occurrences: [],
  };
  for (const [id, needId, configurationId, ...regions] of inventoryRows) {
    const role = policy.prescription.needs[needId].role;
    const technical = role === "functional";
    const dose = {
      sets: 2, method: role === "strength" ? "force" : role, combinationRef: `fixture:${id}`,
      workSeconds: 30, pauseSeconds: technical ? 90 : 150, transitionSeconds: 40,
      dose: technical ? { method: "technical", discipline: "resistance" } : {
        method: "resistance", repetitions: { min: 8, max: 8 },
        load: { unit: "kg", basis: "external_total", value: 20 }, targetRpe: { scale: "rir_rpe", value: 7 },
      },
    };
    const fact = evidenceFor(policy, context, needId, configurationId, dose);
    const previous = context.facts.evidence.find((item) => item.scope.needId === needId
      && item.candidate.configuration.id === configurationId);
    if (previous) previous.doses.push(...fact.doses);
    else context.facts.evidence.push(fact);
    inventory.occurrences.push({
      id, needId, candidate: fact.candidate, combinationRef: dose.combinationRef,
      contributions: regions.map((region) => ({
        region, kind: technical ? "functional" : "direct", evidenceRef: `fixture:contribution:${id}:${region}`,
      })),
    });
  }
  return {
    policy, context, registry, inventory, availability: { status: "CONFIRMED", windows },
    recovery: { version: "fixture:recovery:1", sourceRef: "fixture:c2",
      previous: { status: "ABSENT" }, next: { status: "ABSENT" }, rules: [] },
    maxAttempts: 10000,
  };
}
