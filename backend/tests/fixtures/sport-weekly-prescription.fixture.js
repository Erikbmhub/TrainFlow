import { preparePrescriptionAlternatives } from "../../src/services/sport-prescription-alternatives.domain.ts";
import { weeklyInventoryFixture } from "./sport-weekly-inventory.fixture.js";

export function scenario({ sessions = 4, minutes = 60, fallback = false } = {}) {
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
