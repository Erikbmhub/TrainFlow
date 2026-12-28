// Reproducible, opt-in measurement; wall-clock medians are not test thresholds.
import { performance } from "node:perf_hooks";
import { composeSyntheticWeeklyAssignment } from "../../src/services/sport-weekly-assignment.domain.ts";
import { weeklyInventoryFixture } from "./sport-weekly-inventory.fixture.js";

const anchor = (id) => ({ kind: "occurrence", id });
for (const scenario of ["restricted", "wide"]) {
  for (const sessions of [3, 4, 5, 6]) {
    const input = weeklyInventoryFixture({ sessions, minutes: 60 });
    const first = composeSyntheticWeeklyAssignment(input);
    if (first.status !== "FEASIBLE") throw new Error(`Fixture without witness: ${first.status}`);
    const { windows } = input.availability;
    if (scenario === "restricted") {
      for (const { occurrenceId, windowId, day } of first.allocation) {
        const item = input.inventory.occurrences.find(({ id }) => id === occurrenceId);
        item.allowedWindowIds = [windowId, `d${day % windows.length + 1}`];
      }
    } else {
      windows.push(...windows.map((window) => ({
        ...window, id: `${window.id}-late`, startsAtSeconds: window.startsAtSeconds + 8 * 3600,
      })));
    }
    const start = windows[0].startsAtSeconds;
    input.recovery.previous = { status: "CONFIRMED", startsAtSeconds: start - 1000, endsAtSeconds: start - 60 };
    input.recovery.rules = [{
      id: "edge", evidenceRef: "fixture:edge", first: { kind: "previous" }, second: anchor("F1"), minGapSeconds: 120,
    }, {
      id: "intra", evidenceRef: "fixture:intra", first: anchor("U1"), second: anchor("U2"), minGapSeconds: 1800,
    }, {
      id: "preferred", evidenceRef: "fixture:preferred", first: anchor("F1"), second: anchor("T1"),
      minGapSeconds: 1800, importance: "preferred",
    }];
    input.optimization = { version: "c3-synthetic-lexicographic-v1", sourceRef: "fixture:c4", complementarities: [], continuity: [] };
    const result = composeSyntheticWeeklyAssignment(input); // warm-up
    const milliseconds = Array.from({ length: 5 }, () => {
      const before = performance.now();
      composeSyntheticWeeklyAssignment(input);
      return performance.now() - before;
    }).sort((a, b) => a - b);
    process.stdout.write(`${JSON.stringify({
      scenario, sessions, status: result.status, optimality: result.optimality, attempts: result.attempts,
      ...result.searchMetrics, medianMs: Math.round(milliseconds[2]),
    })}\n`);
  }
}
