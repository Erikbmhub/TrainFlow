import assert from "node:assert/strict";
import test from "node:test";

import { composeSyntheticMicrocycle } from "../src/services/sport-microcycle-composition.domain.ts";
import { validateSportPrescription } from "../src/services/sport-prescription-validation.domain.ts";
import { buildCatalogPreviewFixture, previewCatalogMicrocycle } from "./fixtures/catalog-v2-preview.fixture.js";

const bench = { identity: { id: "bench", version: "i1" }, configuration: { id: "flat", version: "c2" } };
const direct = (region) => ({ region, kind: "direct" });
const frequency = (region, minDays, importance = "required", channel = "muscular") =>
  ({ id: `frequency:${region}`, kind: "frequency", region, minDays, importance, channel });

function exercise(id, contributions = [direct("chest")], count = 1) {
  return {
    occurrence: { id, candidate: structuredClone(bench), combinationRef: "synthetic-dose", alsoSatisfies: [] },
    needId: "press", stimulusId: "press-strength", familyId: "horizontal-press",
    method: "resistance", repetitions: { min: 4, max: 6 }, load: { unit: "bodyweight" },
    targetRpe: { scale: "rir_rpe", value: 7 }, contributions,
    sets: Array.from({ length: count }, (_, n) => ({ id: `${id}:${n + 1}`, workSeconds: 20 })),
  };
}

function block(member) {
  return { method: "straight", exercise: member, betweenRoundsSeconds: 90, transitionAfterSeconds: 5 };
}

function session(day, ...blocks) {
  return { day, preparationSeconds: 60, reserveSeconds: 20, maxSeconds: 800, blocks };
}

function fixture(sessions = [session(1, block(exercise("a")))], extra = []) {
  const policy = {
    schemaVersion: 2, key: { id: "synthetic", version: "2" }, objective: "strength",
    profile: { kind: "custom", emphasis: [] }, levels: { resistance: "intermediate" },
    needs: {
      press: { role: "strength", stimulusId: "press-strength", intensity: "force" },
      shoulder: { role: "strength", stimulusId: "shoulder-strength", intensity: "force" },
      control: { role: "functional", stimulusId: "control-quality", intensity: "quality" },
    },
    frequency: {
      regions: { chest: "applicable", shoulder: "applicable", trunk: "applicable", glutes: "pending" },
      recovery: { status: "unassessed", constraintRefs: [] },
    },
    provenance: { sourceRef: "synthetic", approval: { status: "draft" } },
    completion: {
      version: "synthetic-1", scope: "SYNTHETIC_ONLY",
      criteria: [
        { id: "sessions", kind: "sessions", count: 1, importance: "required" },
        { id: "time", kind: "session_time", maxSeconds: 800, importance: "required" },
        { id: "press", kind: "need", needId: "press", importance: "required" },
        ...extra,
      ],
    },
  };
  const draft = { schemaVersion: 2, policy: { ...policy.key }, weeks: [{ week: 1, sessions }] };
  return { policy, draft };
}

const validate = ({ policy, draft }) => validateSportPrescription(policy, draft);
const volume = (result, region) => result.weeks[0].volume.find((entry) => entry.region === region);
const criterion = (result, id) => result.completeness.weeks[0].criteria.find((entry) => entry.id === id);
const physical = (result) => result.weeks[0].budgets.reduce((sum, budget) => sum + budget.physicalSets, 0);

test("C312-01: una serie con dos aportes directos y dos necesidades cuenta físicamente una vez", () => {
  const member = exercise("a", [direct("chest"), direct("shoulder")]);
  member.occurrence.alsoSatisfies.push({ needId: "shoulder", stimulusId: "shoulder-strength" });
  const result = validate(fixture([session(1, block(member))], [
    { id: "shoulder", kind: "need", needId: "shoulder", importance: "required" },
  ]));
  assert.equal(result.structurallyValid, true);
  assert.equal(result.completeness.status, "COMPLETE");
  assert.equal(criterion(result, "shoulder").status, "SATISFIED");
  assert.equal(physical(result), 1);
  assert.equal(volume(result, "chest").directSets, 1);
  assert.equal(volume(result, "shoulder").directSets, 1);
  assert.deepEqual(result.weeks[0].occurrences[0], {
    day: 1, occurrence: member.occurrence, familyId: member.familyId, method: "resistance",
    needs: [{ needId: "press", stimulusId: "press-strength" }, ...member.occurrence.alsoSatisfies],
    contributions: member.contributions, setIds: ["a:1"],
  });
  assert.notStrictEqual(result.weeks[0].occurrences[0].occurrence.candidate.identity, member.occurrence.candidate.identity);
});

test("C312-02: el secundario conserva su volumen y solo acredita frecuencia con la regla exacta", () => {
  const member = exercise("a", [direct("chest"), { region: "shoulder", kind: "indirect", evidenceRef: "scoped" }]);
  member.occurrence.alsoSatisfies.push({ needId: "shoulder", stimulusId: "shoulder-strength" });
  const input = fixture([session(1, block(member))], [frequency("shoulder", 1)]);
  const unchecked = validate(input);
  assert.equal(physical(unchecked), 1);
  assert.equal(volume(unchecked, "shoulder").indirectSets, 1);
  assert.equal(volume(unchecked, "shoulder").directSets, 0);
  assert.deepEqual(volume(unchecked, "shoulder").exposureDays, []);
  assert.equal(criterion(unchecked, "frequency:shoulder").status, "UNMET");

  input.policy.indirectExposureRules = [{
    needId: "shoulder", familyId: "horizontal-press", region: "shoulder", evidenceRef: "scoped",
  }];
  const checked = validate(input);
  assert.equal(checked.completeness.status, "COMPLETE");
  assert.deepEqual(volume(checked, "shoulder").accreditedIndirectDays, [1]);
  assert.equal(volume(checked, "shoulder").directSets, 0);
});

test("C312-03: trabajo funcional por tiempo no suma hipertrofia ni frecuencia muscular", () => {
  const { repetitions, load, targetRpe, ...work } = exercise("b", [{ region: "trunk", kind: "functional" }]);
  const technical = { ...work, method: "technical", discipline: "resistance", needId: "control", stimulusId: "control-quality" };
  const result = validate(fixture([session(1, block(exercise("a")), block(technical))], [
    frequency("trunk", 1, "required", "functional"),
  ]));
  assert.equal(result.completeness.status, "COMPLETE");
  assert.equal(volume(result, "trunk").functionalSets, 1);
  assert.equal(volume(result, "trunk").directSets, 0);
  assert.deepEqual(volume(result, "trunk").exposureDays, []);
  assert.deepEqual(volume(result, "trunk").functionalDays, [1]);
  assert.deepEqual(result.weeks[0].workByMethod, { resistance: 1, technical: 1, running: 0 });
  assert.equal(physical(result), 2);
});

test("C312-04: duplicar una serie entre semanas no la vuelve a contar ni permite evaluar completitud", () => {
  const input = fixture();
  input.draft.weeks.push({ week: 2, sessions: [session(1, block(exercise("b")))] });
  input.draft.weeks[1].sessions[0].blocks[0].exercise.sets[0].id = "a:1";
  const result = validate(input);
  assert.equal(result.structurallyValid, false);
  assert.ok(result.issues.some(({ code }) => code === "DUPLICATE_OR_INVALID_SET"));
  assert.equal(result.weeks[1].budgets[0].physicalSets, 0);
  assert.equal(result.completeness.status, "NOT_EVALUATED");
});

test("C312-05: repetición de configuración es legítima, repetición de ocurrencia no", () => {
  const second = exercise("b");
  const input = fixture([session(1, block(exercise("a"))), session(4, block(second))], [frequency("chest", 2)]);
  input.policy.completion.criteria[0].count = 2;
  const result = validate(input);
  assert.equal(result.completeness.status, "COMPLETE");
  assert.deepEqual(volume(result, "chest").exposureDays, [1, 4]);
  assert.deepEqual(result.weeks[0].occurrences.map(({ occurrence }) => occurrence.candidate), [bench, bench]);
  second.occurrence.id = "a";
  assert.ok(validate(input).issues.some(({ code }) => code === "DUPLICATE_OCCURRENCE"));
});

test("C312-06: varios bloques y dos canales cualificados el mismo día no simulan frecuencia", () => {
  const member = exercise("a", [direct("chest"), { region: "chest", kind: "indirect", evidenceRef: "rule" }]);
  const input = fixture([session(1, block(member), block(exercise("b")))], [frequency("chest", 2)]);
  input.policy.indirectExposureRules = [{
    needId: "press", familyId: "horizontal-press", region: "chest", evidenceRef: "rule",
  }];
  const result = validate(input);
  assert.equal(result.structurallyValid, true);
  assert.equal(physical(result), 2);
  assert.deepEqual(volume(result, "chest").directDays, [1]);
  assert.deepEqual(volume(result, "chest").accreditedIndirectDays, [1]);
  assert.deepEqual(volume(result, "chest").exposureDays, [1]);
  assert.equal(criterion(result, "frequency:chest").actual, 1);
  assert.equal(result.completeness.status, "INCOMPLETE");
});

test("C312-07: una superserie de tres rondas mantiene seis series, dos pausas y tres transiciones internas", () => {
  const superset = {
    method: "superset", components: [exercise("a", [direct("chest")], 3), exercise("b", [direct("shoulder")], 3)],
    compatibilityEvidenceRef: "synthetic-pair", betweenComponentsSeconds: 10,
    betweenRoundsSeconds: 100, transitionAfterSeconds: 15,
  };
  const input = fixture([session(1, superset)]);
  const result = validate(input);
  assert.equal(result.structurallyValid, true);
  assert.deepEqual(result.weeks[0].budgets[0], {
    day: 1, preparation: 60, work: 120, rest: 200, transitions: 45, reserve: 20,
    max: 800, total: 445, fits: true, physicalSets: 6,
  });
  superset.betweenRoundsSeconds = 120;
  const other = validate(input);
  assert.equal(other.weeks[0].budgets[0].total, 485);
  assert.equal(physical(other), 6);
  assert.deepEqual(other.weeks[0].volume, result.weeks[0].volume);
});

test("C312-08: preferencia no alcanzada o desconocida no invalida los mínimos", () => {
  const result = validate(fixture(undefined, [
    frequency("shoulder", 2, "preferred"), frequency("glutes", 1, "preferred"),
  ]));
  assert.equal(result.completeness.status, "COMPLETE");
  assert.equal(criterion(result, "frequency:shoulder").status, "UNMET");
  assert.equal(criterion(result, "frequency:glutes").status, "INSUFFICIENT_DATA");
  assert.equal(criterion(result, "frequency:glutes").actual, null);
});

test("C312-09: la falta de sesiones y de necesidad se informa sin falsear validez estructural", () => {
  const input = fixture(undefined, [{ id: "other", kind: "need", needId: "control", importance: "required" }]);
  input.policy.completion.criteria[0].count = 3;
  const result = validate(input);
  assert.equal(result.structurallyValid, true);
  assert.equal(result.completeness.status, "INCOMPLETE");
  assert.equal(criterion(result, "sessions").actual, 1);
  assert.equal(criterion(result, "sessions").status, "UNMET");
  assert.equal(criterion(result, "other").status, "UNMET");
  input.draft.weeks[0].sessions = [];
  const empty = validate(input);
  assert.equal(criterion(empty, "sessions").actual, 0);
  assert.equal(criterion(empty, "time").status, "INSUFFICIENT_DATA");
});

test("C312-10: mínimos desconocidos no se acreditan y el techo de política es independiente del de sesión", () => {
  const input = fixture(undefined, [frequency("glutes", 1)]);
  const pending = validate(input);
  assert.equal(pending.completeness.status, "INSUFFICIENT_DATA");
  assert.equal(pending.sportingFeasibility, "NOT_ACCREDITED");
  input.policy.completion.criteria[1].maxSeconds = 100;
  const overPolicy = validate(input);
  assert.equal(overPolicy.structurallyValid, true);
  assert.equal(overPolicy.completeness.status, "INCOMPLETE");
  assert.equal(criterion(overPolicy, "time").actual, 105);
  assert.equal(criterion(overPolicy, "time").status, "UNMET");
  input.draft.weeks[0].sessions[0].maxSeconds = 90;
  const overSession = validate(input);
  assert.equal(overSession.structurallyValid, false);
  assert.equal(criterion(overSession, "time").status, "UNMET");
});

test("C312-11: se rechazan referencias incompletas, enlaces duplicados y criterios no versionados", () => {
  const original = fixture();
  const cases = [
    ["INVALID_OCCURRENCE_REFERENCE", (input, member) => { delete member.occurrence.candidate.configuration.version; }],
    ["DUPLICATE_OCCURRENCE_NEED", (input, member) => {
      member.occurrence.alsoSatisfies.push({ needId: "press", stimulusId: "press-strength" });
    }],
    ["INCOMPATIBLE_NEED_OR_METHOD", (input, member) => {
      member.occurrence.alsoSatisfies.push({ needId: "shoulder", stimulusId: "incorrect" });
    }],
    ["DUPLICATE_OR_INVALID_CONTRIBUTION", (input, member) => { member.contributions.push(direct("chest")); }],
    ["INVALID_COMPLETION_POLICY", (input) => { input.policy.completion.version = ""; }],
    ["INVALID_COMPLETION_POLICY", (input) => { input.policy.completion.criteria.shift(); }],
  ];
  for (const [expected, mutate] of cases) {
    const input = structuredClone(original);
    mutate(input, input.draft.weeks[0].sessions[0].blocks[0].exercise);
    const result = validate(input);
    assert.ok(result.issues.some(({ code }) => code === expected), JSON.stringify(result.issues));
    assert.equal(result.completeness.status, "NOT_EVALUATED");
  }
});

test("C312-12: asignación, borrador e informe comparten ocurrencia y referencia exacta; cálculo puro", () => {
  const input = buildCatalogPreviewFixture({ objective: "strength" });
  const copy = structuredClone(input);
  const result = composeSyntheticMicrocycle(input);
  assert.equal(result.status, "SYNTHETIC_DRAFT");
  assert.deepEqual(composeSyntheticMicrocycle(input), result);
  assert.deepEqual(input, copy);
  const week = result.draft.weeks[0];
  const exercises = new Map(week.sessions.flatMap(({ blocks }) => blocks.flatMap((entry) =>
    (entry.method === "straight" ? [entry.exercise] : entry.components)
      .map((member) => [member.occurrence.id, member]))));
  const ledger = new Map(result.validation.weeks[0].occurrences.map((entry) => [entry.occurrence.id, entry]));
  assert.equal(result.allocation.length, exercises.size);
  assert.equal(ledger.size, exercises.size);
  for (const entry of result.allocation) {
    const member = exercises.get(entry.occurrenceId);
    const evidence = ledger.get(entry.occurrenceId);
    const { identity, configuration } = member.occurrence.candidate;
    assert.deepEqual(JSON.parse(entry.candidateKey), [identity.id, identity.version, configuration.id, configuration.version]);
    assert.equal(entry.combinationRef, member.occurrence.combinationRef);
    assert.equal(entry.day, evidence.day);
    assert.deepEqual(evidence.occurrence, member.occurrence);
    assert.deepEqual(evidence.contributions, member.contributions);
    assert.deepEqual(evidence.setIds, member.sets.map(({ id }) => id));
  }
});

test("C312-13: el compositor oculta el borrador si faltan mínimos sin declarar inviabilidad", () => {
  const input = buildCatalogPreviewFixture({ objective: "strength" });
  const min = input.quantitative.prescription.completion.criteria.find(({ id }) => id === "frequency:chest:muscular");
  min.minDays = 3;
  const result = composeSyntheticMicrocycle(input);
  assert.equal(result.status, "INCOMPLETE_DRAFT");
  assert.equal(result.draft, undefined);
  assert.equal(result.validation.structurallyValid, true);
  assert.equal(criterion(result.validation, min.id).status, "UNMET");
  assert.equal(result.operationallyAuthorized, false);
  assert.equal(result.persistableAsPlan, false);

  min.minDays = 2;
  const request = input.quantitative.prescription.completion.criteria.find(({ id }) => id === "session-count");
  request.count++;
  const missingSession = composeSyntheticMicrocycle(input);
  assert.equal(missingSession.status, "INCOMPLETE_DRAFT");
  assert.equal(missingSession.draft, undefined);
  assert.equal(criterion(missingSession.validation, request.id).actual, 4);

  const criteria = input.quantitative.prescription.completion.criteria;
  criteria.splice(criteria.findIndex(({ kind }) => kind === "need"), 1);
  const missingCriterion = composeSyntheticMicrocycle(input);
  assert.equal(missingCriterion.status, "INVALID_EXPERIMENT");
  assert.ok(missingCriterion.issues.some(({ code }) => code === "MISSING_REQUIRED_COMPLETION_CRITERION"));
});

test("C312-14: la v2 sigue respetando vigencia y exclusión, y no confunde límite de búsqueda con completitud", () => {
  const options = { objective: "strength", excludedIdentityIds: ["kinetic:d586b5aa-c2f4-4cb5-8038-d10b03c3b763"] };
  const input = buildCatalogPreviewFixture(options);
  const result = composeSyntheticMicrocycle(input);
  assert.equal(result.status, "SYNTHETIC_DRAFT");
  assert.ok(result.allocation.every(({ candidateKey }) => JSON.parse(candidateKey)[0] !== options.excludedIdentityIds[0]));
  const stale = composeSyntheticMicrocycle({ ...input, at: input.planning.validity.validUntil + 1 });
  assert.equal(stale.status, "STALE_CONTEXT");
  assert.equal(stale.draft, undefined);
  const limited = previewCatalogMicrocycle({ minutes: 60, calendarDays: [1, 3, 5] });
  assert.equal(limited.issues[0].code, "REQUIRED_SEARCH_LIMIT_REACHED");
  assert.equal(limited.draft, undefined);
  for (const attempt of [result, stale, limited]) {
    assert.equal(attempt.operationallyAuthorized, false);
    assert.equal(attempt.persistableAsPlan, false);
  }
});

test("C312-15: se conservan los cinco totales históricos y los tiempos de referencia", () => {
  const scenarios = [
    ["strength", "custom", 44, [2750, 2340, 2750, 2340]],
    ["hypertrophy", "custom", 56, [2385, 2405, 2385, 2405]],
    ["cuerpo_griego", "male", 67, [3575, 3330, 2515, 2535]],
    ["cuerpo_griego", "female", 67, [3445, 3200, 2905, 2405]],
    ["cuerpo_griego", "custom", 63, [3445, 3200, 2385, 2405]],
  ];
  for (const [objective, kind, expectedSets, expectedSeconds] of scenarios) {
    const result = previewCatalogMicrocycle({ objective, kind });
    assert.equal(result.status, "SYNTHETIC_DRAFT");
    assert.equal(result.validation.completeness.status, "COMPLETE");
    assert.equal(physical(result.validation), expectedSets);
    assert.deepEqual(result.validation.weeks[0].budgets.map(({ total }) => total), expectedSeconds);
    assert.ok(result.validation.notices.some(({ code }) => code === "RECOVERY_NOT_CONFIRMED"));
  }
});
