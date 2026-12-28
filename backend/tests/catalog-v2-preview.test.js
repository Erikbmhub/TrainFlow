import test from "node:test";
import assert from "node:assert/strict";

import {
  buildCatalogPreviewFixture,
  previewCatalogMicrocycle,
} from "./fixtures/catalog-v2-preview.fixture.js";

import {
  documentaryConfigurationDefinitions,
} from "../src/data/catalog-v2/configuration-definitions.ts";

const knownIds = new Set(
  documentaryConfigurationDefinitions.map(
    (entry) => `kinetic:${entry.externalId}`
  )
);

function generated(options) {
  const result = previewCatalogMicrocycle(options);

  assert.equal(
    result.status,
    "SYNTHETIC_DRAFT",
    JSON.stringify(result.issues)
  );

  return result;
}

test("CP-01: fuerza utiliza las identidades reales del catalogo", () => {
  const result = generated({ objective: "strength" });

  assert.ok(result.allocation.length > 0);

  assert.ok(result.allocation.every(
    (entry) => knownIds.has(JSON.parse(entry.candidateKey)[0])
  ));
});

test("CP-02: hipertrofia genera su propio borrador", () => {
  const result = generated({ objective: "hypertrophy" });

  assert.ok(result.allocation.length > 0);
});

test("CP-03: cuerpo griego combina fuerza volumen y funcion", () => {
  const result = generated({ objective: "cuerpo_griego" });

  const needs = result.allocation.map((entry) => entry.needId);

  for (const role of ["strength", "volume", "functional"]) {
    assert.ok(needs.some((need) => need.endsWith(`:${role}`)));
  }
});

test("CP-04: los borradores no autorizan ni persisten planes", () => {
  const result = generated({});

  assert.equal(result.operationallyAuthorized, false);
  assert.equal(result.persistableAsPlan, false);
  assert.equal(result.validation.sportingFeasibility, "NOT_ACCREDITED");
});

test("CP-05: reutiliza perfiles editables y regiones canonicas", () => {
  const input = buildCatalogPreviewFixture({
    kind: "female",
    emphasis: ["chest", "lats"],
  });

  assert.deepEqual(
    input.quantitative.prescription.profile.emphasis,
    ["chest", "lats"]
  );
});

test("CP-06: no modifica necesidades obligatorias por sexo", () => {
  const male = buildCatalogPreviewFixture({ kind: "male" });
  const female = buildCatalogPreviewFixture({ kind: "female" });

  assert.deepEqual(
    male.planning.policy.data.needs,
    female.planning.policy.data.needs
  );

  assert.deepEqual(
    male.quantitative.rules,
    female.quantitative.rules
  );
});

test("CP-07: una exclusion impide reutilizar la identidad", () => {
  const id = "kinetic:d586b5aa-c2f4-4cb5-8038-d10b03c3b763";

  const result = generated({
    objective: "strength",
    excludedIdentityIds: [id],
  });

  assert.ok(result.allocation.every(
    (entry) => JSON.parse(entry.candidateKey)[0] !== id
  ));
});

test("CP-08: el material insuficiente no genera un plan parcial", () => {
  const result = previewCatalogMicrocycle({
    equipment: ["bodyweight"],
  });

  assert.notEqual(result.status, "SYNTHETIC_DRAFT");
  assert.equal(result.operationallyAuthorized, false);
});

test("CP-09: la prioridad experimental distingue referencias por contexto", () => {
  const result = generated({
    objective: "strength",
    preferredConfigurations: ["push-up-floor"],
  });

  assert.ok(result.allocation.some(
    (entry) =>
      entry.needId === "EMPUJE:chest:strength" &&
      JSON.parse(entry.candidateKey)[2] === "push-up-floor"
  ));
});

test("CP-10: mismo contexto produce el mismo resultado", () => {
  assert.deepEqual(
    generated({}),
    generated({})
  );
});

test("CP-11: doce regiones con dos dias musculares y tronco con dos dias funcionales", () => {
  for (const objective of ["hypertrophy", "cuerpo_griego"]) {
    const result = generated({ objective });

    const regions = result.validation.weeks[0].volume
      .filter((entry) =>
          !["hip-abductors", "trunk"].includes(entry.region) &&
        entry.exposureDays.length >= 2
      );

    assert.equal(regions.length, 12);
    const trunk = result.validation.weeks[0].volume.find((entry) => entry.region === "trunk");
    assert.equal(trunk.functionalDays.length, 2);
    assert.equal(trunk.functionalSets, 4);
    assert.equal(trunk.directSets, 0);
    assert.deepEqual(trunk.exposureDays, []);
  }
});

test("CP-12: las ventanas regionales evitan dias consecutivos", () => {
  const result = generated({});

  for (const entry of result.validation.weeks[0].volume) {
    const days = [...new Set([...entry.exposureDays, ...entry.functionalDays])];

    for (let i = 0; i < days.length; i++) {
      for (let j = i + 1; j < days.length; j++) {
        const distance = Math.abs(days[i] - days[j]);

        assert.ok(
          Math.min(distance, 7 - distance) >= 2,
          entry.region
        );
      }
    }
  }
});

test("CP-13: el enfasis aumenta series sin eliminar la base", () => {
  const neutral = generated({ kind: "custom" });
  const male = generated({ kind: "male" });
  const female = generated({ kind: "female" });

  const sets = (result, region) =>
    result.validation.weeks[0].volume.find(
      (entry) => entry.region === region
    ).directSets;

  assert.ok(
    sets(male, "lateral-deltoid") >
    sets(neutral, "lateral-deltoid")
  );

  assert.ok(
    sets(female, "glutes") >
    sets(neutral, "glutes")
  );

  for (const result of [male, female]) {
    assert.ok(
      result.validation.weeks[0].volume
        .filter((entry) => entry.region !== "hip-abductors")
        .every((entry) => (entry.region === "trunk" ? entry.functionalDays : entry.exposureDays).length >= 2)
    );
  }
});

test("CP-14: todas las sesiones respetan el presupuesto de 90 minutos", () => {
  for (const objective of [
    "strength",
    "hypertrophy",
    "cuerpo_griego",
  ]) {
    const result = generated({ objective });

    assert.ok(
      result.validation.weeks[0].budgets.every(
        (budget) => budget.fits && budget.total <= 5400
      )
    );
  }
});

test("CP-15: el escenario de referencia a cuatro dias cabe en 60 minutos", () => {
  const result = generated({ minutes: 60 });
  assert.equal(result.validation.completeness.status, "COMPLETE");
  assert.equal(result.validation.weeks[0].budgets.length, 4);
  assert.ok(result.validation.weeks[0].budgets.every((budget) => budget.fits && budget.total <= 3600));
});
