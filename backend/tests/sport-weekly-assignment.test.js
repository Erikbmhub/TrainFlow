import assert from "node:assert/strict";
import test from "node:test";

import { compareSyntheticAssignmentScores, composeSyntheticWeeklyAssignment } from "../src/services/sport-weekly-assignment.domain.ts";
import { weeklyInventoryFixture } from "./fixtures/sport-weekly-inventory.fixture.js";

const solve = composeSyntheticWeeklyAssignment;
const findItem = (input, id) => input.inventory.occurrences.find((item) => item.id === id);
const fixedThree = ["d1", "d2", "d1", "d2", "d1", "d3", "d2", "d3", "d1", "d3"];

function smallProblem() {
  const input = weeklyInventoryFixture({ sessions: 3, minutes: 60 });
  input.inventory.occurrences.forEach((item, index) => { item.allowedWindowIds = [fixedThree[index]]; });
  return input;
}

function checkBoundary(result) {
  assert.equal(result.operationallyAuthorized, false);
  assert.equal(result.persistableAsPlan, false);
  if (result.status !== "FEASIBLE") assert.equal(result.draft, undefined);
}

test("C2-01: mismo inventario y dosis en 3–6 sesiones exactas con ambos techos", () => {
  let reference;
  for (const minutes of [60, 90]) {
    for (const sessions of [3, 4, 5, 6]) {
      const input = weeklyInventoryFixture({ sessions, minutes });
      const result = solve(input);
      assert.equal(result.status, "FEASIBLE", JSON.stringify(result.diagnostics));
      checkBoundary(result);
      const { weeks, completeness } = result.validation;
      assert.equal(result.draft.weeks[0].sessions.length, sessions);
      assert.equal(completeness.status, "COMPLETE");
      assert.equal(completeness.policyVersion, "c2-synthetic-groups-v1");
      assert.equal(completeness.weeks[0].criteria.filter(({ id, status }) => id.startsWith("group:") && status === "SATISFIED").length, 10);
      assert.deepEqual(weeks[0].workByMethod, { resistance: 16, technical: 4, running: 0 });
      assert.equal(weeks[0].budgets.reduce((count, item) => count + item.physicalSets, 0), 20);
      assert.ok(weeks[0].budgets.every(({ total, max }) => total <= max && max === minutes * 60));
      const blocks = result.draft.weeks[0].sessions.flatMap(({ blocks }) => blocks)
        .sort((a, b) => a.exercise.occurrence.id.localeCompare(b.exercise.occurrence.id));
      reference ??= blocks;
      assert.deepEqual(blocks, reference);
      assert.equal(new Set(weeks[0].occurrences.flatMap(({ setIds }) => setIds)).size, 20);
    }
  }
});

test("C2-02: permutar ventanas, inventario, contribuciones y evidencia conserva testigo y diagnóstico", () => {
  const input = smallProblem();
  const original = structuredClone(input);
  const baseline = solve(input);
  assert.equal(baseline.status, "FEASIBLE");
  assert.deepEqual(input, original);
  input.inventory.occurrences.reverse();
  input.inventory.occurrences.forEach((item) => item.contributions.reverse());
  input.availability.windows.reverse();
  input.context.facts.evidence.reverse();
  assert.deepEqual(solve(input), baseline);
});

test("C2-03: dos haces de hombro en el mismo día dan un día, y la función no da crédito muscular", () => {
  const input = smallProblem();
  findItem(input, "U2").allowedWindowIds = ["d1"];
  const result = solve(input);
  checkBoundary(result);
  assert.equal(result.status, "PROVEN_INFEASIBLE");
  assert.ok(result.diagnostics.some(({ ref, actual, expected }) => ref === "group:shoulders" && actual === 1 && expected === 2));
  assert.ok(!result.diagnostics.some(({ ref }) => ref === "group:trunk"));
});

test("C2-04: secundario con regla acredita frecuencia sin transformarse en volumen directo", () => {
  const input = smallProblem();
  const item = findItem(input, "U2");
  const entry = item.contributions.find(({ region }) => region === "chest");
  entry.kind = "indirect";
  assert.equal(solve(input).status, "PROVEN_INFEASIBLE");
  input.policy.prescription.indirectExposureRules = [{
    region: "chest", needId: item.needId, familyId: `synthetic:${item.candidate.configuration.id}`, evidenceRef: entry.evidenceRef,
  }];
  const result = solve(input);
  assert.equal(result.status, "FEASIBLE");
  const chest = result.validation.weeks[0].volume.find(({ region }) => region === "chest");
  assert.deepEqual(chest.exposureDays, [1, 2]);
  assert.equal(chest.directSets, 2);
  assert.equal(chest.indirectSets, 2);
  assert.equal(result.validation.weeks[0].workByMethod.resistance, 16);
});

test("C2-05: relación compartida exige la misma dosis física y no crea series extra", () => {
  const input = smallProblem();
  const item = findItem(input, "U1");
  const primary = input.context.facts.evidence.find(({ scope }) => scope.needId === item.needId);
  const alternate = input.context.facts.evidence.find(({ scope }) => scope.needId === "EMPUJE:volume");
  alternate.doses.push({ ...structuredClone(primary.doses[0]), method: "volume" });
  item.additionalNeedIds = ["EMPUJE:volume"];
  const result = solve(input);
  assert.equal(result.status, "FEASIBLE");
  const shared = result.validation.weeks[0].occurrences.find(({ occurrence }) => occurrence.id === item.id);
  assert.equal(shared.needs.length, 2);
  assert.equal(shared.setIds.length, 2);
  assert.equal(result.validation.weeks[0].workByMethod.resistance, 16);
  alternate.doses.at(-1).dose.repetitions.max = 9;
  const mismatch = solve(input);
  assert.equal(mismatch.status, "INVALID_INPUT");
  assert.ok(mismatch.diagnostics.some(({ code }) => code === "SHARED_DOSE_MISMATCH"));
});

test("C2-06: veto entre microciclos y falta de hora tienen resultados distintos", () => {
  const input = smallProblem();
  const start = input.availability.windows[0].startsAtSeconds;
  input.recovery.rules = [{
    id: "fixture:edge", evidenceRef: "fixture:rule", first: { kind: "previous" },
    second: { kind: "occurrence", id: "U1" }, minGapSeconds: 120,
  }];
  input.recovery.previous = { status: "CONFIRMED", startsAtSeconds: start - 3600, endsAtSeconds: start - 60 };
  let result = solve(input);
  assert.equal(result.status, "PROVEN_INFEASIBLE");
  assert.ok(result.diagnostics.some(({ code, ref }) => code === "RECOVERY_VETO" && ref === "fixture:edge"));
  delete input.availability.windows[0].startsAtSeconds;
  result = solve(input);
  assert.equal(result.status, "INSUFFICIENT_CONTEXT");
  assert.ok(result.diagnostics.some(({ code }) => code === "RECOVERY_UNKNOWN"));
  input.recovery.previous = { status: "ABSENT" };
  result = solve(input);
  assert.equal(result.status, "FEASIBLE");
  assert.equal(result.recovery[0].status, "NOT_APPLICABLE");
});

test("C2-07: cuatro estados diferenciados, sin relleno ni planes parciales", () => {
  const input = weeklyInventoryFixture({ sessions: 6 });
  const limited = solve({ ...input, maxAttempts: 0 });
  assert.equal(limited.status, "SEARCH_INCONCLUSIVE");
  assert.equal(limited.attempts, 0);
  const unknown = solve({ ...input, availability: { status: "UNKNOWN" } });
  assert.equal(unknown.status, "INSUFFICIENT_CONTEXT");
  input.inventory.occurrences.length = 5;
  const impossible = solve(input);
  assert.equal(impossible.status, "PROVEN_INFEASIBLE");
  assert.ok(impossible.diagnostics.some(({ code }) => code === "INSUFFICIENT_OCCURRENCES_FOR_SESSIONS"));
  for (const result of [limited, unknown, impossible]) checkBoundary(result);
});

test("C2-08: ninguna segunda ventana del mismo día sustituye un día distinto", () => {
  const input = smallProblem();
  const monday = input.availability.windows[0];
  input.availability.windows = [monday, { ...monday, id: "other-slot" }, input.availability.windows[1]];
  const result = solve(input);
  assert.equal(result.status, "PROVEN_INFEASIBLE");
  assert.deepEqual(result.diagnostics[0], { code: "INSUFFICIENT_AVAILABLE_DAYS", actual: 2, expected: 3 });
});

test("C2-09: exclusión, contexto caducado y falta de oferta no habilitan un plan", () => {
  const input = smallProblem();
  const candidate = findItem(input, "U1").candidate;
  input.context.facts.excludedIdentityIds = [candidate.identity.id];
  assert.equal(solve(input).diagnostics[0].code, "FIXED_OCCURRENCE_EXCLUDED");
  input.context.facts.excludedIdentityIds = [];
  input.context.at = input.context.validity.validUntil;
  assert.equal(solve(input).diagnostics[0].code, "STALE_CANDIDATE_CONTEXT");
  input.context.at = 20;
  input.context.facts.evidence = [];
  const missing = solve(input);
  assert.equal(missing.status, "INSUFFICIENT_CONTEXT");
  assert.ok(missing.diagnostics.some(({ code }) => code === "EXACT_INVENTORY_OFFER_UNCONFIRMED"));
  checkBoundary(missing);
});

// Oráculo cartesiano: enumera todas las asignaciones pequeñas sin podar ni
// usar el buscador. En este fixture, cada par cubre grupos disjuntos y los
// tiempos caben salvo cuando se declara el límite pequeño en la prueba.
function exhaustiveSmall(input) {
  const items = input.inventory.occurrences;
  const assignments = items.reduce((all, { allowedWindowIds }) =>
    all.flatMap((partial) => allowedWindowIds.map((id) => [...partial, id])), [[]]);
  return assignments.some((days) => {
    if (new Set(days).size !== 3 || [[0, 1], [2, 3], [4, 5], [6, 7]].some(([a, b]) => days[a] === days[b])) return false;
    return [...new Set(days)].every((id) => {
      const window = input.availability.windows.find((entry) => entry.id === id);
      const seconds = days.reduce((sum, day, i) => sum + (day !== id ? 0 : i < 8 ? 250 : 190), 900);
      return seconds <= Math.min(3600, window.maxSeconds);
    });
  });
}

test("C2-10: el retroceso coincide con enumeración exhaustiva en espacios pequeños", () => {
  for (const maxSeconds of [5400, 1150]) {
    for (const upperWindows of [["d1"], ["d1", "d2"]]) {
      for (const functionalWindows of [["d2"], ["d2", "d3"]]) {
        const input = smallProblem();
        findItem(input, "U2").allowedWindowIds = upperWindows;
        findItem(input, "F2").allowedWindowIds = functionalWindows;
        input.availability.windows[2].maxSeconds = maxSeconds;
        const expected = exhaustiveSmall(input);
        const result = solve(input);
        assert.equal(result.status, expected ? "FEASIBLE" : "PROVEN_INFEASIBLE", JSON.stringify(result.diagnostics));
      }
    }
  }
});

test("C2-11: los componentes lexicográficos no se compensan con coste logístico", () => {
  const best = { priorities: [0, 0, 0, 1, 3, 1000], key: "z" };
  const worse = { priorities: [0, 0, 1, 0, 0, 0], key: "a" };
  assert.ok(compareSyntheticAssignmentScores(best, worse) < 0);
  assert.ok(compareSyntheticAssignmentScores(worse, best) > 0);
  assert.ok(compareSyntheticAssignmentScores(best, { ...best, key: "a" }) > 0);
  assert.equal(compareSyntheticAssignmentScores(best, structuredClone(best)), 0);
});

test("C2-12: un veto de recuperación puede forzar retroceso sin falsear el borde semanal", () => {
  const input = smallProblem();
  findItem(input, "U1").allowedWindowIds = ["d1", "d2"];
  findItem(input, "U2").allowedWindowIds = ["d1", "d2"];
  const start = input.availability.windows[0].startsAtSeconds;
  input.recovery.rules = [{
    id: "fixture:edge", evidenceRef: "fixture:rule", first: { kind: "occurrence", id: "U1" },
    second: { kind: "previous" }, minGapSeconds: 120,
  }];
  input.recovery.previous = { status: "CONFIRMED", startsAtSeconds: start - 3600, endsAtSeconds: start - 60 };
  const result = solve(input);
  assert.equal(result.status, "FEASIBLE");
  assert.equal(result.allocation.find(({ occurrenceId }) => occurrenceId === "U1").day, 2);
  assert.equal(result.optimality, "NOT_EVALUATED");
  assert.ok(result.rejectedAlternatives.some(({ code }) => code === "RECOVERY_VETO"));
  input.recovery.previous.startsAtSeconds = start + 5 * 86400;
  input.recovery.previous.endsAtSeconds = input.recovery.previous.startsAtSeconds + 1800;
  assert.equal(solve(input).status, "PROVEN_INFEASIBLE");
});

test("C2-13: la mezcla de estímulos y el volumen regional no sustituyen un día faltante", () => {
  const input = smallProblem();
  const found = solve(input);
  assert.equal(found.status, "FEASIBLE");
  const availableRoles = new Set(found.validation.weeks[0].occurrences.flatMap(({ needs }) =>
    needs.map(({ needId }) => input.policy.prescription.needs[needId].role)));
  assert.deepEqual([...availableRoles].sort(), ["functional", "strength", "volume"]);
  findItem(input, "U2").allowedWindowIds = ["d1"];
  const deficit = solve(input);
  assert.equal(deficit.status, "PROVEN_INFEASIBLE");
  assert.ok(deficit.diagnostics.some(({ code, ref }) => code === "REQUIRED_CRITERION_UNMET" && ref === "group:chest"));
  assert.ok(!deficit.diagnostics.some(({ ref }) => ref?.startsWith("need:")));
});
