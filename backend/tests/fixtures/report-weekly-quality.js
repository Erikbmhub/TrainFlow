import { Session } from "node:inspector/promises";
import { performance } from "node:perf_hooks";
import { prepareSportCandidates } from "../../src/services/sport-candidate-preparation.domain.ts";
import { composeSyntheticWeeklyPrescription } from "../../src/services/sport-weekly-prescription.domain.ts";
import { compareLowerBodyQuality } from "./sport-weekly-quality.fixture.js";
import { scenario } from "./sport-weekly-prescription.fixture.js";

const comparisons = compareLowerBodyQuality().map(({ name, assignment, volume }) => ({
  name, priorities: assignment.score.priorities,
  order: [1, 3].map((index) => assignment.journeys[index].occurrenceIds),
  durationSeconds: assignment.validation.weeks[0].budgets.map(({ total }) => total),
  resistanceSets: volume.resistanceSets, technicalUnits: volume.technicalUnits,
  recovery: assignment.recovery.map(({ id, gapSeconds }) => ({ id, gapSeconds })),
}));
const session = new Session();
session.connect();
const measurements = [];
try {
  await session.post("Profiler.enable");
  await session.post("Profiler.startPreciseCoverage", { callCount: true, detailed: false });
  for (const fallback of [false, true]) {
    const input = scenario({ fallback });
    await session.post("Profiler.takePreciseCoverage"); // Zero counts after constructing the fixture.
    const result = composeSyntheticWeeklyPrescription(input);
    const { result: coverage } = await session.post("Profiler.takePreciseCoverage");
    const calls = coverage.find(({ url }) => url.endsWith("/sport-candidate-preparation.domain.ts"))
      ?.functions.find(({ functionName }) => functionName === "prepareSportCandidates")?.ranges[0].count;
    if (result.status !== "FEASIBLE" || calls === undefined) throw new Error("Cannot measure the full successful scenario");
    measurements.push({ fallback, assignmentCalls: result.budget.assignmentCalls, preparationCalls: calls,
      sameSnapshotRevalidations: calls - 1 });
  }
} finally {
  session.disconnect();
}

const { policy, registry, context } = scenario({ fallback: true });
const prepare = () => prepareSportCandidates(policy, registry, context);
for (let index = 0; index < 10; index++) prepare();
const samples = Array.from({ length: 31 }, () => {
  const start = performance.now();
  prepare();
  return performance.now() - start;
}).sort((a, b) => a - b);
console.log(JSON.stringify({ node: process.version, comparisons, measurements,
  isolatedPreparationMs: { samples: samples.length, median: samples[15], p90: samples[27] },
}, null, 2));
