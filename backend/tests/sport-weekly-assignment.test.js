import assert from "node:assert/strict";
import test from "node:test";

import { compareSyntheticAssignmentScores, composeSyntheticWeeklyAssignment } from "../src/services/sport-weekly-assignment.domain.ts";
import { weeklyInventoryFixture } from "./fixtures/sport-weekly-inventory.fixture.js";
import { cuerpoGriegoD3 } from "./fixtures/cuerpo-griego-d3.fixture.js";

const solve = composeSyntheticWeeklyAssignment;

test("D3: catálogo documental, cuatro ventanas, mínimos, complementariedad y recuperación sintética", () => {
  const input = cuerpoGriegoD3();
  const result = solve(input);
  assert.equal(result.status, "FEASIBLE");
  assert.equal(result.optimality, "PROVEN_OPTIMAL");
  assert.deepEqual(result.journeys.map(({ id }) => id), ["A1", "A2", "A3", "A4"]);
  checkBoundary(result);
  const { completeness, weeks } = result.validation;
  const required = completeness.weeks[0].criteria.filter(({ importance }) => importance === "required");
  assert.equal(required.filter(({ id, actual }) => id.startsWith("group:") && actual === 2).length, 10);
  assert.equal(required.filter(({ id }) => id.startsWith("need:")).length, 5);
  assert.ok(required.every(({ status }) => status === "SATISFIED"));
  assert.deepEqual(weeks[0].budgets.map(({ day, total }) => [day, total]), [[1, 2550], [2, 1800], [4, 2430], [6, 1800]]);
  assert.deepEqual(weeks[0].workByMethod, { resistance: 40, technical: 4, running: 0 });
  assert.equal(new Set(weeks[0].occurrences.flatMap(({ setIds }) => setIds)).size, 44);
  assert.equal(result.score.details.complementaryDeficits.length, 0);
  assert.equal(result.recovery.length, 13);
  assert.ok(result.recovery.every(({ status }) => status === "MET"));
});
const findItem = (input, id) => input.inventory.occurrences.find((item) => item.id === id);
const fixedThree = ["d1", "d2", "d1", "d2", "d1", "d3", "d2", "d3", "d1", "d3"];

function smallProblem(overrides) {
  const input = weeklyInventoryFixture({ sessions: 3, minutes: 60, ...overrides });
  input.inventory.occurrences.forEach((item, index) => { item.allowedWindowIds = [fixedThree[index]]; });
  return input;
}

function checkBoundary(result) {
  assert.equal(result.operationallyAuthorized, false);
  assert.equal(result.persistableAsPlan, false);
  if (result.status !== "FEASIBLE") assert.equal(result.draft, undefined);
}

test("D4: desplazar ventanas conserva identidades, agrupación y orden de las jornadas", () => {
  const first = solve(smallProblem());
  assert.equal(first.status, "FEASIBLE");
  const moved = smallProblem();
  moved.journeys = first.journeys;
  moved.availability.windows = moved.availability.windows.slice(0, 3).map((window) => ({
    ...window, id: `moved-${window.id}`, day: window.day + 1, startsAtSeconds: window.startsAtSeconds + 86400,
  }));
  for (const item of moved.inventory.occurrences) item.allowedWindowIds = item.allowedWindowIds.map((id) => `moved-${id}`);
  const result = solve(moved);
  assert.equal(result.status, "FEASIBLE");
  assert.deepEqual(result.journeys, first.journeys);
  assert.deepEqual(result.journeySchedule.map(({ day }) => day), [2, 3, 4]);
  assert.deepEqual(result.draft.weeks[0].sessions.map(({ blocks }) => blocks),
    first.draft.weeks[0].sessions.map(({ blocks }) => blocks));
  assert.equal(result.validation.completeness.status, "COMPLETE");
  moved.recovery.previous = { status: "CONFIRMED", startsAtSeconds: 160000, endsAtSeconds: 172750 };
  moved.recovery.rules = [{
    id: "edge", evidenceRef: "fixture:edge", first: { kind: "previous" },
    second: { kind: "occurrence", id: "U1" }, minGapSeconds: 120,
  }];
  const rejected = solve(moved);
  assert.equal(rejected.status, "PROVEN_INFEASIBLE");
  assert.ok(rejected.diagnostics.some(({ code }) => code === "RECOVERY_VETO"));
  checkBoundary(rejected);
});

test("D4: jornadas diferentes no acreditan días distintos ni admiten intercambiar identidades", () => {
  const input = smallProblem();
  input.journeys = solve(input).journeys;
  // Horas diferentes el mismo día no constituyen una segunda exposición diaria.
  input.availability.windows[1].day = 1;
  const sameDay = solve(input);
  assert.equal(sameDay.status, "PROVEN_INFEASIBLE");
  assert.ok(sameDay.diagnostics.some(({ code }) => code === "INSUFFICIENT_REACHABLE_DAYS"));
  input.availability.windows[1].day = 2;
  for (const item of input.inventory.occurrences) {
    item.allowedWindowIds = item.allowedWindowIds.map((id) => id === "d1" ? "d2" : id === "d2" ? "d1" : id);
  }
  const reversed = solve(input);
  assert.equal(reversed.status, "PROVEN_INFEASIBLE");
  assert.ok(reversed.searchMetrics.journeyPlacement > 0);
  input.journeys = [input.journeys[1], input.journeys[0], input.journeys[2]];
  assert.equal(solve(input).diagnostics[0].code, "INVALID_JOURNEY_SEQUENCE");
});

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

function optimization() {
  return { version: "c3-synthetic-lexicographic-v1", sourceRef: "fixture:c3", complementarities: [], continuity: [] };
}

function interchangeableUpperDays(emphasis = []) {
  const input = smallProblem({ profile: { kind: "custom", emphasis } });
  input.optimization = optimization();
  for (const id of ["U1", "U2"]) findItem(input, id).allowedWindowIds = ["d1", "d2"];
  findItem(input, "T1").contributions.push(...["anterior-deltoid", "lateral-deltoid"].map((region) =>
    ({ region, kind: "direct", evidenceRef: "fixture:c3:deltoids" })));
  return input;
}

const assignedDay = (result, id) => result.allocation.find(({ occurrenceId }) => occurrenceId === id).day;
const anchor = (id) => ({ kind: "occurrence", id });

test("C3-01: se optimiza el énfasis en su orden explícito; complementariedad tiene precedencia", () => {
  const emphasis = ["anterior-deltoid", "lateral-deltoid"];
  const input = interchangeableUpperDays(emphasis);
  const result = solve(input);
  assert.equal(result.optimality, "PROVEN_OPTIMAL");
  assert.equal(result.searchComplete, true);
  assert.equal(assignedDay(result, "U1"), 2);
  assert.deepEqual(result.score.priorities[3], [0, 1]);
  assert.equal(assignedDay(solve(interchangeableUpperDays([...emphasis].reverse())), "U1"), 1);
  input.optimization.complementarities.push({
    id: "pair", evidenceRef: "fixture:complement", first: "U1", second: "F1", placement: "same_session",
  });
  const complementary = solve(input);
  assert.equal(assignedDay(complementary, "U1"), 1);
  assert.deepEqual(complementary.score.priorities.slice(2, 4), [complementary.score.details.unmetNeeds.length, [1, 0]]);
  assert.equal(complementary.score.details.complementaryDeficits.length, 0);
  checkBoundary(complementary);
});

test("C3-02: interferencia conocida entre sesiones gana a complementariedad; un veto no se puntúa", () => {
  const input = interchangeableUpperDays();
  input.optimization.complementarities.push({
    id: "pair", evidenceRef: "fixture:complement", first: "U1", second: "F1", placement: "same_session",
  });
  const rule = {
    id: "intra", evidenceRef: "fixture:gap", first: anchor("U1"), second: anchor("T1"),
    minGapSeconds: 100, importance: "preferred",
  };
  input.recovery.rules = [rule];
  assert.equal(assignedDay(solve(input), "U1"), 2);
  rule.importance = "required";
  input.recovery.rules.push({ ...rule, id: "second-veto", second: anchor("T2") });
  const rejected = solve(input);
  assert.equal(rejected.status, "PROVEN_INFEASIBLE");
  assert.ok(rejected.diagnostics.some(({ code }) => code === "RECOVERY_VETO"));
  checkBoundary(rejected);
});

test("C3-03: siguiente microciclo, interferencia preferente y datos ausentes comparados en común", () => {
  const input = interchangeableUpperDays();
  const start = input.availability.windows[1].startsAtSeconds;
  input.recovery.next = { status: "CONFIRMED", startsAtSeconds: start + 3700, endsAtSeconds: start + 7200 };
  input.recovery.rules = [{
    id: "next", evidenceRef: "fixture:next", first: { kind: "next" }, second: anchor("U1"),
    minGapSeconds: 120, importance: "preferred",
  }];
  const known = solve(input);
  assert.equal(assignedDay(known, "U1"), 1);
  assert.equal(known.optimality, "PROVEN_OPTIMAL");
  delete input.availability.windows[0].startsAtSeconds;
  const unknown = solve(input);
  assert.equal(unknown.optimality, "CONTEXT_LIMITED");
  assert.deepEqual(unknown.preferenceUncertainty.recoveryRuleIds, ["next"]);
  assert.equal(unknown.score.priorities[1], 0);
  // La ventana sin hora no gana por falta de evidencia: gana el énfasis de la otra.
  input.policy.prescription.profile.emphasis.push("anterior-deltoid");
  const emphasized = solve(input);
  assert.equal(assignedDay(emphasized, "U1"), 2);
  assert.equal(emphasized.recovery[0].status, "INTERFERENCE");
  assert.equal(emphasized.score.priorities[1], 0);
  input.recovery.rules[0].importance = "required";
  assert.equal(solve(input).status, "INSUFFICIENT_CONTEXT");
  input.recovery.next = { status: "ABSENT" };
  assert.equal(solve(input).optimality, "PROVEN_OPTIMAL");
});

test("C3-04: continuidad acreditada y logística real de preparación y transiciones", () => {
  const input = interchangeableUpperDays();
  const item = findItem(input, "U1");
  input.optimization.continuity.push({ occurrenceId: "U1", needId: item.needId, evidenceRef: "fixture:continuity", preferredDay: 2 });
  const unknown = solve(input);
  assert.equal(unknown.optimality, "CONTEXT_LIMITED");
  assert.equal(unknown.preferenceUncertainty.continuity.length, 1);
  input.context.facts.continuityByNeed = {
    [item.needId]: { ...item.candidate, comparability: "CONFIRMED", evidenceRef: "fixture:continuity" },
  };
  const confirmed = solve(input);
  assert.equal(confirmed.optimality, "PROVEN_OPTIMAL");
  assert.equal(assignedDay(confirmed, "U1"), 2);
  assert.equal(confirmed.score.priorities[4], 0);
  const priority = input.context.facts.evidence.find(({ scope }) => scope.needId === item.needId).priority;
  assert.ok(confirmed.score.details.adequacyDeficits.some(({ occurrenceId }) => occurrenceId === item.id));
  priority.adequacy = "PREFERRED";
  assert.equal(solve(input).score.priorities[0], confirmed.score.priorities[0] - 1);

  const fixed = smallProblem();
  fixed.optimization = optimization();
  fixed.availability.windows.push({ ...fixed.availability.windows[2], id: "cheap", preparationSeconds: 100, reserveSeconds: 1000 });
  for (const id of ["L2", "P2", "F2"]) findItem(fixed, id).allowedWindowIds.push("cheap");
  const cheap = solve(fixed);
  assert.equal(cheap.allocation.find(({ occurrenceId }) => occurrenceId === "F2").windowId, "cheap");
  assert.equal(cheap.score.priorities[5], 1300 + 40 * 10);
  assert.equal(cheap.validation.weeks[0].workByMethod.resistance, 16);
});

test("C3-05: presupuesto antes y después del primer testigo, y agotamiento justo en el límite", () => {
  const input = interchangeableUpperDays(["anterior-deltoid"]);
  const { optimization: _, ...firstOnly } = input;
  const first = solve(firstOnly);
  const optimal = solve(input);
  const before = solve({ ...input, maxAttempts: first.attempts - 1 });
  assert.equal(before.status, "SEARCH_INCONCLUSIVE");
  checkBoundary(before);
  const limited = solve({ ...input, maxAttempts: first.attempts });
  assert.equal(limited.status, "FEASIBLE");
  assert.equal(limited.optimality, "SEARCH_LIMITED");
  assert.equal(limited.searchComplete, false);
  assert.deepEqual(limited.allocation, first.allocation);
  assert.ok(compareSyntheticAssignmentScores(optimal.score, limited.score) < 0);
  assert.deepEqual(solve({ ...input, maxAttempts: optimal.attempts }), optimal);
});

test("C3-06: desempate canónico y determinismo al permutar inventario, agenda y reglas", () => {
  const input = smallProblem();
  input.optimization = optimization();
  input.availability.windows.push({ ...input.availability.windows[2], id: "other-slot" });
  for (const id of ["L2", "P2", "F2"]) findItem(input, id).allowedWindowIds.push("other-slot");
  input.recovery.rules = ["b", "a"].map((id) => ({
    id, evidenceRef: "fixture:tie", first: anchor("U1"), second: anchor("U2"), minGapSeconds: 0, importance: "preferred",
  }));
  const baseline = solve(input);
  assert.equal(baseline.optimality, "PROVEN_OPTIMAL");
  assert.equal(baseline.allocation.find(({ occurrenceId }) => occurrenceId === "F2").windowId, "d3");
  const before = structuredClone(input);
  assert.deepEqual(solve(input), baseline);
  assert.deepEqual(input, before);
  input.availability.windows.reverse();
  input.inventory.occurrences.reverse();
  input.inventory.occurrences.forEach((item) => item.allowedWindowIds.reverse());
  input.recovery.rules.reverse();
  input.context.facts.evidence.reverse();
  assert.deepEqual(solve(input), baseline);
});

test("C3-07: optimizar no altera dosis, contabilidad ni frecuencia exacta de 3–6", () => {
  for (const minutes of [60, 90]) {
    for (const sessions of [3, 4, 5, 6]) {
      const input = weeklyInventoryFixture({ sessions, minutes });
      const base = solve(input);
      assert.equal(base.status, "FEASIBLE");
      for (const { occurrenceId, windowId } of base.allocation) findItem(input, occurrenceId).allowedWindowIds = [windowId];
      input.optimization = optimization();
      const optimized = solve(input);
      assert.equal(optimized.optimality, "PROVEN_OPTIMAL");
      assert.deepEqual(optimized.draft, base.draft);
      assert.deepEqual(optimized.validation, base.validation);
      checkBoundary(optimized);
    }
  }
});

test("C3-08: reglas sin evidencia, papeles no complementarios o versión desconocida no son admisibles", () => {
  const input = smallProblem();
  input.optimization = optimization();
  input.optimization.complementarities.push({
    id: "pair", evidenceRef: "fixture:pair", first: "F1", second: "F2", placement: "same_session",
  });
  assert.equal(solve(input).status, "INVALID_INPUT");
  input.optimization.complementarities[0].second = "U1";
  input.optimization.complementarities[0].evidenceRef = "";
  assert.equal(solve(input).status, "INVALID_INPUT");
  input.optimization.complementarities = [];
  input.optimization.version = "future";
  assert.equal(solve(input).status, "INVALID_INPUT");
});

test("C3-09: una rama con recuperación obligatoria desconocida no invalida un testigo conocido", () => {
  const input = interchangeableUpperDays();
  delete input.availability.windows[0].startsAtSeconds;
  input.recovery.rules = [{
    id: "previous", evidenceRef: "fixture:previous", first: { kind: "previous" }, second: anchor("U1"),
    minGapSeconds: 120,
  }];
  input.recovery.previous = { status: "CONFIRMED", startsAtSeconds: 100, endsAtSeconds: 200 };
  const result = solve(input);
  assert.equal(result.status, "FEASIBLE");
  assert.equal(result.optimality, "CONTEXT_LIMITED");
  assert.equal(result.searchComplete, true);
  assert.equal(assignedDay(result, "U1"), 2);
  assert.ok(result.rejectedAlternatives.some(({ code }) => code === "RECOVERY_UNKNOWN"));
  checkBoundary(result);
});

test("C4-01: las podas combinadas conservan el óptimo y no confunden vetos, tiempo o frecuencia", () => {
  const input = interchangeableUpperDays(["anterior-deltoid"]);
  const early = input.availability.windows[0];
  const late = { ...early, id: "d1-late", startsAtSeconds: early.startsAtSeconds + 8 * 3600, preparationSeconds: 700 };
  const short = { ...late, id: "d1-short", maxSeconds: 400 };
  input.availability.windows.push(late, short);
  for (const item of input.inventory.occurrences.filter(({ allowedWindowIds }) => allowedWindowIds.includes("d1"))) {
    item.allowedWindowIds.push(late.id, short.id);
  }
  input.recovery.previous = { status: "CONFIRMED", startsAtSeconds: early.startsAtSeconds - 1000, endsAtSeconds: early.startsAtSeconds - 60 };
  input.recovery.rules = [{
    id: "hard-edge", evidenceRef: "fixture:edge", first: { kind: "previous" }, second: anchor("U1"), minGapSeconds: 120,
  }, {
    id: "soft-intra", evidenceRef: "fixture:intra", first: anchor("U1"), second: anchor("T2"),
    minGapSeconds: 0, importance: "preferred",
  }];
  const result = solve(input);
  assert.equal(result.optimality, "PROVEN_OPTIMAL");
  assert.equal(assignedDay(result, "U1"), 1);
  assert.equal(result.allocation.find(({ occurrenceId }) => occurrenceId === "U1").windowId, late.id);
  assert.equal(result.score.priorities[1], 0);
  assert.deepEqual(result.score.priorities[3], [1]); // El énfasis preferiría U1 en d2.
  assert.equal(result.searchMetrics.feasibleWitnesses, 3); // U1 tarde, o U2 temprano/tarde.
  assert.ok(result.searchMetrics.recoveryVeto > 0);
  assert.ok(result.searchMetrics.timeBudget > 0);
  assert.ok(result.searchMetrics.sameDayWindow > 0);
  assert.ok(result.rejectedAlternatives.some(({ code, ref }) => code === "RECOVERY_VETO" && ref === "hard-edge"));
  assert.ok(result.rejectedAlternatives.some(({ code, ref }) => code === "TIME_BUDGET_EXCEEDED_OR_INVALID" && ref === short.id));
  assert.equal(result.validation.completeness.status, "COMPLETE");
  assert.deepEqual(result.validation.weeks[0].workByMethod, { resistance: 16, technical: 4, running: 0 });
  checkBoundary(result);
});
