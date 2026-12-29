import assert from "node:assert/strict";
import test from "node:test";
import { preparePrescriptionAlternatives } from "../src/services/sport-prescription-alternatives.domain.ts";
import { selectWeeklyPrescriptionInventory } from "../src/services/sport-weekly-inventory.domain.ts";
import { weeklyInventoryFixture } from "./fixtures/sport-weekly-inventory.fixture.js";
import { evidenceFor } from "./fixtures/sport-policy-context.fixture.js";

function scenario(overrides = {}, { mismatched = false } = {}) {
  const { policy, registry, context, inventory } = weeklyInventoryFixture(overrides);
  const force = context.facts.evidence.find(({ scope }) => scope.needId === "EMPUJE:strength");
  const volume = context.facts.evidence.find(({ scope }) => scope.needId === "EMPUJE:volume");
  const shared = { ...force.doses[0], method: "volume", sets: mismatched ? 3 : 2 };
  volume.doses.push(shared);
  // Alternative that raises chest direct credit, but with a different physical dose.
  force.doses.push({ ...force.doses[0], combinationRef: "fixture:U1-more", sets: 3 });
  const { alternatives } = preparePrescriptionAlternatives(policy, registry, context);
  const ref = (needId, combinationRef) => alternatives.find((item) =>
    item.needId === needId && item.offer.combinationRef === combinationRef).id;
  const opportunities = inventory.occurrences.map(({ id, needId, combinationRef, contributions }) => ({
    id, options: [{ primaryId: ref(needId, combinationRef), contributions, targetEffortRef: `fixture:effort:${id}` }],
  }));
  const u1 = opportunities.find(({ id }) => id === "U1");
  u1.options[0].sharedIds = [ref("EMPUJE:volume", "fixture:U1")];
  u1.options[0].sharedEvidenceRef = "fixture:shared-stimuli";
  u1.options[0].contributions = [...u1.options[0].contributions,
    { region: "chest", kind: "indirect", evidenceRef: "fixture:secondary" }];
  u1.options.push({ primaryId: ref("EMPUJE:strength", "fixture:U1-more"),
    contributions: u1.options[0].contributions, targetEffortRef: "fixture:effort:U1-more" });
  const space = { scope: "SYNTHETIC_ONLY", snapshotRef: context.facts.snapshotRef, sourceRef: "fixture:closed",
    completeness: "CLOSED", opportunities, maxAttempts: 10000 };
  return { run: () => selectWeeklyPrescriptionInventory(policy, registry, context, space), space };
}

test("F.3.2: un inventario reparte créditos potenciales y cobra una dosis compartida una sola vez", () => {
  const { run } = scenario();
  const result = run();
  assert.equal(result.status, "FEASIBLE_INVENTORY");
  assert.equal(result.search, "EXHAUSTED");
  assert.equal(result.schedule, "NOT_EVALUATED");
  assert.ok(result.inventories.some(({ occurrences }) => occurrences.some(({ combinationRef }) => combinationRef === "fixture:U1-more")));
  const inventory = result.inventories.find(({ occurrences }) =>
    occurrences.some(({ combinationRef }) => combinationRef === "fixture:U1"));
  assert.ok(inventory);
  const shared = inventory.occurrences.find(({ id }) => id === "U1");
  assert.deepEqual(shared.additionalNeedIds, ["EMPUJE:volume"]);
  assert.equal(shared.combinationRef, "fixture:U1");
  assert.deepEqual(inventory.volume.primaryRoleSets, { strength: 4, volume: 12 });
  assert.equal(inventory.volume.technicalUnits, 2);
  assert.equal(inventory.volume.resistanceSets, 16);
  assert.equal(inventory.volume.violations.length, 0);
  assert.deepEqual(inventory.volume.credits.find(({ region }) => region === "chest"),
    { region: "chest", directSets: 4, indirectSets: 2, functionalSets: 0 });
  assert.ok(Object.values(inventory.potentialGroupExposures).every((count) => count === 2));
  assert.equal(inventory.traces.find(({ occurrenceId }) => occurrenceId === "U1").sharedEvidenceRef, "fixture:shared-stimuli");
  assert.ok(inventory.occurrences.every(({ day, allowedWindowIds }) => day === undefined && allowedWindowIds === undefined));
  assert.equal(inventory.operationallyAuthorized || inventory.persistableAsPlan, false);
});

test("F.3.2: no depende de la agenda ni del orden de oportunidades, opciones y aportes", () => {
  const one = scenario({ sessions: 3, minutes: 60 });
  const two = scenario({ sessions: 6, minutes: 90 });
  two.space.opportunities.reverse();
  for (const { options } of two.space.opportunities) {
    options.reverse();
    for (const option of options) option.contributions = [...option.contributions].reverse();
  }
  const before = structuredClone(two.space);
  assert.deepEqual(two.run(), one.run());
  assert.deepEqual(two.space, before);
});

test("F.3.2: separa conflicto probado, evidencia insuficiente y corte con o sin testigo", () => {
  const { space, run } = scenario();
  space.maxAttempts = 0;
  assert.equal(run().status, "SEARCH_INCONCLUSIVE");
  space.maxAttempts = space.opportunities.length;
  const partialSearch = run();
  assert.equal(partialSearch.status, "FEASIBLE_INVENTORY");
  assert.equal(partialSearch.search, "LIMIT");
  space.maxAttempts = 10000;
  space.conflicts = [["L1", "L2"]];
  const conflict = run();
  assert.equal(conflict.status, "PROVEN_INFEASIBLE");
  assert.ok(conflict.diagnostics.some(({ code }) => code === "OCCURRENCE_CONFLICT"));
  space.completeness = "PARTIAL";
  assert.equal(run().status, "INSUFFICIENT_EVIDENCE");
  space.completeness = "CLOSED";
  space.conflicts = [];
  delete space.opportunities.find(({ id }) => id === "L1").options[0].targetEffortRef;
  const missing = run();
  assert.equal(missing.status, "INSUFFICIENT_EVIDENCE");
  assert.ok(missing.diagnostics.some(({ code }) => code === "DOSE_CONTEXT_EVIDENCE_INSUFFICIENT"));
});

test("F.3.2: no acepta compartir tuplas distintas ni duplicar un crédito de la misma clase", () => {
  const mismatch = scenario({}, { mismatched: true }).run();
  assert.equal(mismatch.status, "INVALID_INPUT");
  assert.ok(mismatch.diagnostics.some(({ code }) => code === "SHARED_DOSE_MISMATCH"));
  const { space, run } = scenario();
  const first = space.opportunities[0].options[0];
  first.contributions = [...first.contributions, first.contributions[0]];
  assert.ok(run().diagnostics.some(({ code }) => code === "INVALID_OR_DUPLICATE_CONTRIBUTION"));
});

test("F.3.2: un exceso directo inevitable se poda, y un secundario sin crédito no sustituye exposición", () => {
  const { space, run } = scenario();
  for (const { id, options } of space.opportunities) {
    if (!["U1", "U2"].includes(id)) {
      for (const option of options.filter(({ contributions }) => contributions.every(({ kind }) => kind !== "functional"))) {
        option.contributions = [...option.contributions, { region: "chest", kind: "direct", evidenceRef: "fixture:cross-credit" }];
      }
    }
  }
  const exceeded = run();
  assert.equal(exceeded.status, "PROVEN_INFEASIBLE");
  assert.ok(exceeded.diagnostics.some(({ code }) => code === "VOLUME_CEILING_EXCEEDED"));
  const secondary = scenario();
  const leg = secondary.space.opportunities.find(({ id }) => id === "L1").options[0];
  leg.contributions = leg.contributions.map((credit) => credit.region === "calves" ? { ...credit, kind: "indirect" } : credit);
  assert.equal(secondary.run().status, "PROVEN_INFEASIBLE");
});
