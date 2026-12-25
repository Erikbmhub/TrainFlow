import test from "node:test";
import assert from "node:assert/strict";

import { composeSyntheticMicrocycle } from "../src/services/sport-microcycle-composition.domain.ts";
import { quantitativeHypotheses } from "../src/services/sport-quantitative-bands.ts";

const pool = [
  ["pressForce", "press", "strength", "force", "chest"],
  ["hingeForce", "hinge", "strength", "force", "hamstrings"],
  ["pressVolume", "press", "volume", "volume", "chest"],
  ["hingeVolume", "hinge", "volume", "volume", "hamstrings"],
  ["control", "control", "functional", "functional", "trunk"],
  ["deltsFront", "delts-front", "volume", "high_reps", "deltoides-anteriores"],
  ["glutes", "glutes", "volume", "volume", "gluteos"],
  ["back", "back", "volume", "volume", "espalda-alta"],
  ["deltsRear", "delts-rear", "volume", "high_reps", "deltoides-posteriores"],
];
const key = (id, version = "1") => ({
  identity: { id: `fixture-${id}`, version: "1" },
  configuration: { id: "fixture-setup", version },
});
const calendarDays = [1, 2, 4, 6];
const forceNeeds = ["pressForce", "hingeForce"];
const volumeNeeds = ["pressVolume", "hingeVolume"];

function fixture(
  objective = "cuerpo_griego",
  kind = "male",
  emphasis = ["deltoides-anteriores"],
) {
  const required = new Set(
    objective === "strength"
      ? forceNeeds
      : objective === "hypertrophy"
        ? volumeNeeds
        : [...forceNeeds, ...volumeNeeds, "control"],
  );
  const policyKey = { id: `fixture-policy-${objective}`, version: "1" };
  const snapshot = {
    snapshotRef: `fixture-${objective}`,
    scope: {
      contextRef: "fixture-context",
      objectiveId: objective,
      levelId: "intermediate",
    },
    policy: policyKey,
    equipmentRevision: "equipment-1",
    configurationsRevision: "configuration-1",
    evidenceRevision: "evidence-1",
    exclusionsRevision: "exclusions-1",
    catalogRevision: "catalog-1",
  };
  const bind = (data) => ({ snapshotRef: snapshot.snapshotRef, data });
  const needs = {},
    prescriptionNeeds = {},
    selectionByNeed = {},
    candidatesByNeed = {},
    continuityByNeed = {};
  const offers = [],
    rules = [];
  for (const [needId, reference, role, method, region] of pool) {
    const compulsory = required.has(needId);
    if (
      !compulsory &&
      (forceNeeds.includes(needId) ||
        volumeNeeds.includes(needId) ||
        needId === "control")
    )
      continue;
    const stimulusId = `fixture-${needId}`;
    needs[needId] = { kind: compulsory ? "required" : "complementary" };
    prescriptionNeeds[needId] = {
      stimulusId,
      role,
      intensity: { strength: "force", volume: "volume", functional: "quality" }[
        role
      ],
    };
    selectionByNeed[needId] = {
      stimulusId,
      ordering: "ADEQUACY_THEN_CONTINUITY_V1",
      priorities: [],
    };
    candidatesByNeed[needId] = [];
    rules.push({ needId, method, phase: "habitual", exposures: 2 });
    for (const member of [
      key(reference),
      ...(needId === "pressForce" ? [key("alternative")] : []),
    ]) {
      const scope = {
        ...member,
        needId,
        contextRef: snapshot.scope.contextRef,
        policy: policyKey,
      };
      candidatesByNeed[needId].push({
        ...member,
        approval: { scope, status: "approved" },
        requirements: {
          setup: {
            required: true,
            kind: "contextual",
            allowedSources: ["context_check"],
          },
        },
        evidence: [
          {
            scope,
            ref: "fixture-setup-check",
            requirementId: "setup",
            source: "context_check",
            outcome: "confirmed",
          },
        ],
      });
      selectionByNeed[needId].priorities.push({
        ...member,
        adequacy: "SUITABLE",
        role: "GENERAL",
        evidenceRef: "fixture-priority",
      });
      const reps =
        method === "force"
          ? { min: 4, max: 6 }
          : method === "high_reps"
            ? { min: 15, max: 20 }
            : { min: 8, max: 12 };
      offers.push({
        needId,
        candidate: member,
        familyId: `fixture-family-${reference}`,
        contributions: [{ region, kind: "direct" }],
        combinationRef: `fixture-combination-${needId}`,
        availableDays: [...calendarDays],
        dose:
          method === "functional"
            ? { method: "technical", discipline: "resistance" }
            : {
                method: "resistance",
                repetitions: reps,
                load: { unit: "kg", value: 1, basis: "external_total" },
                targetRpe: { scale: "rir_rpe", value: 7 },
              },
        sets: method === "force" ? 3 : 2,
        workSeconds: method === "force" ? 25 : method === "high_reps" ? 60 : 40,
        pauseSeconds: method === "force" ? 180 : 90,
        transitionSeconds: 60,
      });
    }
    if (needId === "pressForce")
      continuityByNeed[needId] = {
        ...key(reference),
        comparability: "CONFIRMED",
        evidenceRef: "fixture-comparable",
      };
  }
  return {
    planning: {
      validity: { snapshot, evaluatedAt: 100, validUntil: 200 },
      policy: bind({
        ...policyKey,
        context: { ...snapshot.scope },
        needs,
        cycleCheckIds: [],
        selectionByNeed,
      }),
      facts: bind({
        requestedContextIds: [],
        excludedIdentityIds: [],
        candidatesByNeed,
        continuityByNeed,
      }),
    },
    current: structuredClone(snapshot),
    at: 100,
    quantitative: {
      schemaVersion: 1,
      hypothesisVersion: quantitativeHypotheses.version,
      ratification: "SYNTHETIC_ONLY",
      ratificationRef: "fixture-c3.8.4",
      rules,
      complementarySetBudget: 4,
      prescription: {
        schemaVersion: 1,
        key: policyKey,
        objective,
        profile: { kind, emphasis },
        levels: { resistance: "intermediate" },
        needs: prescriptionNeeds,
        frequency: {
          regions: { chest: "applicable", hamstrings: "applicable" },
          recovery: { status: "unassessed", constraintRefs: [] },
        },
        provenance: {
          sourceRef: "fixture-source",
          approval: { status: "draft" },
        },
      },
    },
    fixture: {
      snapshotRef: snapshot.snapshotRef,
      offers,
      pairs: [],
      calendar: calendarDays.map((day) => ({
        day,
        preparationSeconds: 600,
        reserveSeconds: 300,
        maxSeconds: 3600,
      })),
    },
  };
}

function generated(input) {
  const result = composeSyntheticMicrocycle(input);
  assert.equal(result.status, "SYNTHETIC_DRAFT", JSON.stringify(result.issues));
  return result;
}

function doseFor(week, needId) {
  for (const session of week.sessions) {
    for (const block of session.blocks) {
      const exercise = (
        block.method === "straight" ? [block.exercise] : block.components
      ).find((item) => item.needId === needId);
      if (exercise) return exercise;
    }
  }
}

const counts = (result) =>
  result.validation.weeks[0].budgets.reduce(
    (sum, budget) => sum + budget.physicalSets,
    0,
  );

test("MC-01: composición determinista, sin mutar entradas y sin autorización ni persistencia", () => {
  const input = fixture();
  const original = structuredClone(input);
  const first = generated(input);
  assert.deepEqual(input, original);
  input.fixture.calendar.reverse();
  input.fixture.offers.reverse();
  input.planning.facts.data.candidatesByNeed.pressForce.reverse();
  assert.deepEqual(generated(input), first);
  assert.equal(first.operationallyAuthorized, false);
  assert.equal(first.persistableAsPlan, false);
  assert.equal(first.validation.declaredApproval, "draft");
  assert.equal(first.validation.sportingFeasibility, "NOT_ACCREDITED");
});

test("MC-02: el objetivo modifica necesidades y dosis del mismo candidato, no solo el nombre", () => {
  const force = generated(fixture("strength"));
  const volume = generated(fixture("hypertrophy"));
  const greek = generated(fixture("cuerpo_griego"));
  assert.equal(
    force.allocation.find(({ needId }) => needId === "pressForce").candidateKey,
    volume.allocation.find(({ needId }) => needId === "pressVolume")
      .candidateKey,
  );
  assert.deepEqual(doseFor(force.draft.weeks[0], "pressForce").repetitions, {
    min: 4,
    max: 6,
  });
  assert.deepEqual(doseFor(volume.draft.weeks[0], "pressVolume").repetitions, {
    min: 8,
    max: 12,
  });
  assert.equal(doseFor(greek.draft.weeks[0], "control").method, "technical");
  assert.deepEqual(
    [counts(force), counts(volume), counts(greek)],
    [16, 12, 28],
  );
});

test("MC-03: los tres énfasis redistribuyen el mismo cupo complementario", () => {
  for (const [kind, region, id] of [
    ["male", "deltoides-anteriores", "deltsFront"],
    ["female", "gluteos", "glutes"],
    ["custom", "espalda-alta", "back"],
  ]) {
    const result = generated(fixture("cuerpo_griego", kind, [region]));
    assert.deepEqual(result.complementarySets, { used: 4, unused: 0 });
    assert.equal(
      result.allocation.filter(({ needId }) => needId === id).length,
      2,
    );
    assert.equal(
      result.validation.weeks[0].volume.find((entry) => entry.region === region)
        .directSets,
      4,
    );
    assert.deepEqual(result.missingEmphasis, []);
    assert.equal(counts(result), 28);
  }
});

test("MC-04: continuidad reutiliza la referencia y disponibilidad o exclusión cambian la elección", () => {
  const input = fixture("strength");
  const original = generated(input);
  const chosen = (result) =>
    result.allocation.filter(({ needId }) => needId === "pressForce");
  assert.equal(chosen(original).length, 2);
  assert.equal(
    new Set(chosen(original).map(({ candidateKey }) => candidateKey)).size,
    1,
  );
  assert.ok(
    chosen(original).every(({ candidateKey }) =>
      candidateKey.includes("fixture-press"),
    ),
  );

  input.fixture.offers.find(
    ({ needId, candidate }) =>
      needId === "pressForce" && candidate.identity.id === "fixture-press",
  ).availableDays = [1];
  assert.equal(
    new Set(chosen(generated(input)).map(({ candidateKey }) => candidateKey))
      .size,
    2,
  );
  input.planning.facts.data.excludedIdentityIds = ["fixture-press"];
  assert.ok(
    chosen(generated(input)).every(({ candidateKey }) =>
      candidateKey.includes("fixture-alternative"),
    ),
  );
});

test("MC-05: distintos ejercicios el mismo día y regiones no representadas no ocultan falta de frecuencia", () => {
  const input = fixture("strength");
  input.quantitative.rules.find(
    ({ needId }) => needId === "pressForce",
  ).exposures = 1;
  input.quantitative.prescription.frequency.regions["deltoides-posteriores"] =
    "applicable";
  input.quantitative.prescription.profile.emphasis.push("deltoides-medios");
  const complement = input.fixture.offers.find(
    ({ needId }) => needId === "deltsFront",
  );
  complement.availableDays = [1];
  complement.contributions.push({ region: "chest", kind: "direct" });
  const result = generated(input);
  assert.deepEqual(
    result.validation.weeks[0].volume.find(({ region }) => region === "chest"),
    { region: "chest", directSets: 5, indirectSets: 0, exposureDays: [1] },
  );
  for (const region of ["chest", "deltoides-posteriores"]) {
    assert.ok(
      result.validation.notices.some(
        ({ code, path }) =>
          code === "INSUFFICIENT_WEEKLY_EXPOSURES" && path.endsWith(region),
      ),
    );
  }
  assert.deepEqual(result.missingEmphasis, ["deltoides-medios"]);
});

test("MC-06: tiempo insuficiente no recorta pausas ni entrega un borrador incompleto", () => {
  const input = fixture("strength");
  input.fixture.calendar.forEach((day) => {
    day.maxSeconds = 1200;
  });
  const result = composeSyntheticMicrocycle(input);
  assert.equal(result.status, "UNCOMPOSABLE");
  assert.ok(
    result.issues.some(
      ({ code }) => code === "TIME_BUDGET_EXCEEDED_OR_INVALID",
    ),
  );
  assert.equal(Object.hasOwn(result, "draft"), false);
});

function pairFixture() {
  const input = fixture("hypertrophy", "custom", [
    "deltoides-anteriores",
    "deltoides-posteriores",
  ]);
  const first = input.fixture.offers.find(
    ({ needId }) => needId === "deltsFront",
  );
  const second = input.fixture.offers.find(
    ({ needId }) => needId === "deltsRear",
  );
  // Both regional complements share the only available day and have exactly two rounds.
  first.availableDays = [1];
  second.availableDays = [1];
  input.fixture.offers
    .filter(({ needId }) => needId === "glutes" || needId === "back")
    .forEach((offer) => {
      offer.availableDays = [];
    });
  input.fixture.pairs.push({
    first,
    second,
    contextRef: "fixture-context",
    evidenceRef: "fixture-tested-pair",
    transitionSeconds: 25,
    pauseSeconds: 120,
  });
  return input;
}

test("MC-07: una superserie exacta combina dos regiones con una sola pausa", () => {
  const input = pairFixture();
  const result = generated(input);
  const pair = result.draft.weeks[0].sessions
    .flatMap(({ blocks }) => blocks)
    .find(({ method }) => method === "superset");
  assert.ok(pair);
  assert.equal(pair.betweenRoundsSeconds, 120);
  assert.equal(pair.betweenComponentsSeconds, 25);
  assert.deepEqual(
    pair.components.map(({ sets }) => sets.length),
    [2, 2],
  );
  assert.equal(counts(result), 12);
});

test("MC-08: no transferir pruebas de pares entre contexto, configuración o descansos", () => {
  for (const change of [
    (pair) => {
      pair.contextRef = "other-context";
    },
    (pair) => {
      pair.first = { ...pair.first, candidate: key("delts-front", "2") };
    },
    (pair, input) => {
      input.fixture.offers.find(
        ({ needId }) => needId === "deltsFront",
      ).pauseSeconds = 120;
      pair.pauseSeconds = 90;
    },
  ]) {
    const input = pairFixture();
    change(input.fixture.pairs[0], input);
    const result = generated(input);
    assert.equal(
      result.draft.weeks[0].sessions
        .flatMap(({ blocks }) => blocks)
        .some(({ method }) => method === "superset"),
      false,
    );
    assert.equal(counts(result), 12);
  }
});

test("MC-09: política incompleta o aprobada operativamente no entra en el experimento", () => {
  const input = fixture();
  input.quantitative.rules = input.quantitative.rules.filter(
    ({ needId }) => needId !== "control",
  );
  assert.ok(
    composeSyntheticMicrocycle(input).issues.some(
      ({ code }) => code === "INCOMPLETE_OR_MISMATCHED_NEED",
    ),
  );
  input.quantitative.prescription.provenance.approval = {
    status: "approved",
    decisionRef: "test",
  };
  assert.equal(composeSyntheticMicrocycle(input).status, "INVALID_EXPERIMENT");
});

test("MC-10: tiempo suficiente no acredita recuperación y el contexto obsoleto no se usa", () => {
  const input = fixture();
  const result = generated(input);
  assert.ok(result.validation.weeks[0].budgets.every(({ fits }) => fits));
  assert.ok(
    result.validation.notices.some(
      ({ code }) => code === "RECOVERY_NOT_CONFIRMED",
    ),
  );
  assert.equal(result.validation.sportingFeasibility, "NOT_ACCREDITED");
  input.current.equipmentRevision = "equipment-2";
  assert.equal(composeSyntheticMicrocycle(input).status, "STALE_CONTEXT");
});

test("MC-11: rango alto en necesidad obligatoria; no se fabrican combinaciones desde extremos", () => {
  const input = fixture("hypertrophy");
  input.quantitative.rules.find(
    ({ needId }) => needId === "pressVolume",
  ).method = "high_reps";
  const offer = input.fixture.offers.find(
    ({ needId }) => needId === "pressVolume",
  );
  offer.dose.repetitions = { min: 15, max: 20 };
  assert.deepEqual(
    doseFor(generated(input).draft.weeks[0], "pressVolume").repetitions,
    { min: 15, max: 20 },
  );
  offer.combinationRef = "";
  const rejected = composeSyntheticMicrocycle(input);
  assert.equal(rejected.status, "UNCOMPOSABLE");
  assert.ok(
    rejected.notices.some(
      ({ code }) => code === "COMBINATION_ABSENT_AMBIGUOUS_OR_OUTSIDE_BAND",
    ),
  );
});

test("MC-12: cobertura insuficiente no se fuerza y otras disciplinas no generan programas", () => {
  const input = fixture("hypertrophy");
  input.planning.facts.data.excludedIdentityIds = ["fixture-press"];
  const rejected = composeSyntheticMicrocycle(input);
  assert.equal(rejected.status, "UNCOMPOSABLE");
  assert.equal(rejected.coverage.status, "CONTEXT_UNSUPPORTED");
  assert.equal(Object.hasOwn(rejected, "draft"), false);
  for (const objective of ["hybrid", "running"]) {
    input.quantitative.prescription.objective = objective;
    assert.ok(
      composeSyntheticMicrocycle(input).issues.some(
        ({ code }) => code === "DISCIPLINE_NOT_COMPOSED_IN_THIS_BLOCK",
      ),
    );
  }
});

test("MC-13: el backtracking encuentra una distribución alternativa válida", () => {
  const input = fixture("strength");

  input.quantitative.complementarySetBudget = 0;

  input.quantitative.rules
    .filter(({ needId }) => forceNeeds.includes(needId))
    .forEach((rule) => {
      rule.exposures = 1;
    });

  input.fixture.calendar = input.fixture.calendar
    .filter(({ day }) => day === 1 || day === 2)
    .map((window) => ({
      ...window,
      maxSeconds: 1500,
    }));

  input.fixture.offers.forEach((offer) => {
    if (offer.needId === "pressForce") {
      offer.availableDays = [1, 2];
    }

    if (offer.needId === "hingeForce") {
      offer.availableDays = [1];
    }
  });

  const original = structuredClone(input);
  const result = generated(input);

  assert.equal(
    result.allocation.find(({ needId }) => needId === "pressForce").day,
    2,
  );

  assert.equal(
    result.allocation.find(({ needId }) => needId === "hingeForce").day,
    1,
  );

  assert.deepEqual(input, original);
  assert.deepEqual(generated(input), result);
});
test("MC-14: agota las alternativas sin generar un borrador incompleto", () => {
  const input = fixture("strength");

  input.quantitative.complementarySetBudget = 0;

  input.quantitative.rules
    .filter(({ needId }) => forceNeeds.includes(needId))
    .forEach((rule) => {
      rule.exposures = 1;
    });

  input.fixture.calendar.forEach((window) => {
    window.maxSeconds = 1500;
  });

  input.fixture.offers.forEach((offer) => {
    if (forceNeeds.includes(offer.needId)) {
      offer.availableDays = [1];
    }
  });

  const original = structuredClone(input);
  const result = composeSyntheticMicrocycle(input);

  assert.equal(result.status, "UNCOMPOSABLE");
  assert.ok(
    result.issues.some(
      ({ code }) => code === "REQUIRED_PLACEMENT_SEARCH_EXHAUSTED",
    ),
  );
  assert.equal(Object.hasOwn(result, "draft"), false);
  assert.deepEqual(input, original);
});

test("MC-15: distingue el límite de búsqueda del agotamiento de alternativas", () => {
  const input = fixture("strength");

  input.quantitative.complementarySetBudget = 0;

  input.quantitative.rules.find(
    ({ needId }) => needId === "pressForce",
  ).exposures = 7;

  input.quantitative.rules.find(
    ({ needId }) => needId === "hingeForce",
  ).exposures = 1;

  input.fixture.calendar = Array.from({ length: 7 }, (_, index) => ({
    day: index + 1,
    preparationSeconds: 600,
    reserveSeconds: 300,
    maxSeconds: 1500,
  }));

  input.fixture.offers.forEach((offer) => {
    if (offer.needId === "pressForce") {
      offer.availableDays = [1, 2, 3, 4, 5, 6, 7];
    }

    if (offer.needId === "hingeForce") {
      offer.availableDays = [1];
    }
  });

  const result = composeSyntheticMicrocycle(input);

  assert.equal(result.status, "UNCOMPOSABLE");
  assert.ok(
    result.issues.some(({ code }) => code === "REQUIRED_SEARCH_LIMIT_REACHED"),
  );
  assert.equal(Object.hasOwn(result, "draft"), false);
});
function constrainedStrengthFixture(days) {
  const input = fixture("strength");

  input.quantitative.complementarySetBudget = 0;

  input.quantitative.rules
    .filter(({ needId }) => forceNeeds.includes(needId))
    .forEach((rule) => {
      rule.exposures = 1;
    });

  input.fixture.calendar = input.fixture.calendar
    .filter(({ day }) => days.includes(day))
    .map((window) => ({
      ...window,
      maxSeconds: 1500,
    }));

  return input;
}

function alternativeStrengthFixture() {
  const input = constrainedStrengthFixture([1, 2]);

  input.fixture.offers.forEach((offer) => {
    if (offer.needId === "pressForce") {
      offer.availableDays =
        offer.candidate.identity.id === "fixture-press" ? [1] : [2];
    }

    if (offer.needId === "hingeForce") {
      offer.availableDays = [1];
    }
  });

  return input;
}

test("MC-16: utiliza una variante elegible cuando la preferente bloquea otra necesidad", () => {
  const input = alternativeStrengthFixture();
  const result = generated(input);

  const press = result.allocation.find(({ needId }) => needId === "pressForce");

  const hinge = result.allocation.find(({ needId }) => needId === "hingeForce");

  assert.equal(press.day, 2);
  assert.ok(press.candidateKey.includes("fixture-alternative"));
  assert.equal(hinge.day, 1);
  assert.equal(counts(result), 6);
});

test("MC-17: retrocede varios niveles sin duplicar exposiciones ni series", () => {
  const input = constrainedStrengthFixture([1, 2, 4]);

  input.quantitative.rules.find(
    ({ needId }) => needId === "pressForce",
  ).exposures = 2;

  input.fixture.offers.forEach((offer) => {
    if (offer.needId === "pressForce") {
      offer.availableDays =
        offer.candidate.identity.id === "fixture-press" ? [1, 2] : [4];
    }

    if (offer.needId === "hingeForce") {
      offer.availableDays = [1];
    }
  });

  const original = structuredClone(input);
  const result = generated(input);

  const pressDays = result.allocation
    .filter(({ needId }) => needId === "pressForce")
    .map(({ day }) => day)
    .sort((a, b) => a - b);

  assert.deepEqual(pressDays, [2, 4]);

  assert.equal(
    result.allocation.find(({ needId }) => needId === "hingeForce").day,
    1,
  );

  assert.equal(result.allocation.length, 3);
  assert.equal(counts(result), 9);
  assert.deepEqual(input, original);
});

test("MC-18: no inventa disponibilidad cuando faltan días compatibles", () => {
  const input = constrainedStrengthFixture([1, 2]);

  input.fixture.offers
    .filter(({ needId }) => needId === "hingeForce")
    .forEach((offer) => {
      offer.availableDays = [];
    });

  const original = structuredClone(input);
  const result = composeSyntheticMicrocycle(input);

  assert.equal(result.status, "UNCOMPOSABLE");

  assert.ok(
    result.issues.some(
      ({ code }) => code === "REQUIRED_PLACEMENT_SEARCH_EXHAUSTED",
    ),
  );

  assert.equal(Object.hasOwn(result, "draft"), false);
  assert.deepEqual(input, original);
});

test("MC-19: los complementos no desplazan las necesidades obligatorias", () => {
  const input = alternativeStrengthFixture();

  const baseline = generated(input);

  input.quantitative.complementarySetBudget = 4;

  const result = generated(input);

  const mandatoryAllocations = result.allocation.filter(({ needId }) =>
    forceNeeds.includes(needId),
  );

  assert.deepEqual(mandatoryAllocations, baseline.allocation);

  assert.deepEqual(result.complementarySets, {
    used: 0,
    unused: 4,
  });

  assert.equal(counts(result), 6);

  assert.ok(result.validation.weeks[0].budgets.every(({ fits }) => fits));
});

test("MC-20: el backtracking conserva el determinismo al reordenar las entradas", () => {
  const input = alternativeStrengthFixture();

  const original = generated(input);

  input.fixture.calendar.reverse();
  input.fixture.offers.reverse();
  input.planning.facts.data.candidatesByNeed.pressForce.reverse();
  input.planning.policy.data.selectionByNeed.pressForce.priorities.reverse();

  assert.deepEqual(generated(input), original);

  assert.equal(original.operationallyAuthorized, false);
  assert.equal(original.persistableAsPlan, false);
});
