import test from "node:test";
import assert from "node:assert/strict";

import { buildObjectivePolicyReview } from "../src/services/sport-objective-policy-review.domain.ts";

import { buildDocumentaryConfigurationRegistry } from "../src/services/catalog-v2-configurations.domain.ts";

import { documentaryConfigurationDefinitions } from "../src/data/catalog-v2/configuration-definitions.ts";

function fixture(objective = "strength") {
  const ids = [
    "EMPUJE",
    "TRACCION",
    "RODILLA",
    "BISAGRA",
    "POSTERIOR",
    "TRONCO",
    "PIERNA_COMPLEMENTO",
    "AEROBICO",
  ];

  const matrix = {
    bloque: "C3.7.2",
    necesidades: Object.fromEntries(ids.map((id) => [id, id])),
    matriz: [
      {
        objetivo: "fuerza",
        nivel: "intermedio",
        obligatorias: ["EMPUJE", "TRACCION", "RODILLA", "BISAGRA"],
        complementarias: ["TRONCO", "PIERNA_COMPLEMENTO"],
        contextuales: [],
      },
      {
        objetivo: "hipertrofia",
        nivel: "intermedio",
        obligatorias: ["EMPUJE", "TRACCION", "RODILLA", "POSTERIOR"],
        complementarias: ["TRONCO", "PIERNA_COMPLEMENTO"],
        contextuales: ["BISAGRA"],
      },
      {
        objetivo: "cuerpo_griego",
        nivel: "intermedio",
        obligatorias: ["EMPUJE", "TRACCION", "RODILLA", "POSTERIOR", "TRONCO"],
        complementarias: ["PIERNA_COMPLEMENTO"],
        contextuales: ["BISAGRA", "AEROBICO"],
      },
    ],
  };

  const entries = documentaryConfigurationDefinitions.map((definition) => ({
    key: `kinetic:${definition.externalId}`,
    status:
      definition.role === "CORE" ? "CORE_CONDITIONED" : "COMPLEMENTARY_REVIEW",
    sportsValidated: false,
    v2Eligible: false,
  }));

  return {
    objective,
    level: "intermediate",
    matrix,
    registry: buildDocumentaryConfigurationRegistry(entries),
  };
}

function need(result, needId) {
  return result.needs.find((entry) => entry.needId === needId);
}

test("OP-01: fuerza conserva la bisagra como necesidad obligatoria", () => {
  const result = buildObjectivePolicyReview(fixture());

  assert.equal(need(result, "BISAGRA").required, true);
  assert.deepEqual(result.missingRequiredProposals, ["BISAGRA"]);
});

test("OP-02: hipertrofia distingue posterior de bisagra", () => {
  const result = buildObjectivePolicyReview(fixture("hypertrophy"));

  assert.ok(need(result, "POSTERIOR").candidates.length > 0);
  assert.equal(need(result, "BISAGRA").required, false);
  assert.deepEqual(need(result, "BISAGRA").candidates, []);
});

test("OP-03: cuerpo griego combina tres funciones deportivas", () => {
  const result = buildObjectivePolicyReview(fixture("cuerpo_griego"));

  assert.deepEqual(result.requiredRoles, ["strength", "volume", "functional"]);

  assert.equal(need(result, "TRONCO").required, true);

  const press = need(result, "EMPUJE").candidates.find(
    (candidate) => candidate.configuration.id === "bench-press-barbell-flat",
  );

  assert.deepEqual(press.proposedRoles, ["strength", "volume"]);
});

test("OP-04: una identidad admite funciones distintas segun objetivo", () => {
  const force = buildObjectivePolicyReview(fixture());
  const volume = buildObjectivePolicyReview(fixture("hypertrophy"));

  const press = (result) =>
    need(result, "EMPUJE").candidates.find(
      (entry) => entry.configuration.id === "bench-press-barbell-flat",
    );

  assert.equal(press(force).identityId, press(volume).identityId);

  assert.deepEqual(press(force).proposedRoles, ["strength"]);
  assert.deepEqual(press(volume).proposedRoles, ["volume"]);
});

test("OP-05: activar una necesidad contextual conserva sus limites", () => {
  const input = fixture("cuerpo_griego");
  input.requestedContextualNeeds = ["BISAGRA"];

  const result = buildObjectivePolicyReview(input);

  assert.equal(need(result, "BISAGRA").required, true);
  assert.ok(result.missingRequiredProposals.includes("BISAGRA"));
});

test("OP-06: no confunde candidatura con prioridad o elegibilidad", () => {
  const result = buildObjectivePolicyReview(fixture());

  assert.equal(result.operationallyAuthorized, false);

  for (const need of result.needs) {
    for (const candidate of need.candidates) {
      assert.equal(candidate.priority, null);
      assert.equal(candidate.eligibility, "PENDING_REVIEW");
    }
  }
});

test("OP-07: rechaza una configuracion trasladada a otra identidad", () => {
  const input = fixture();
  input.registry.proposals[0].identityId = "incorrecta";

  assert.throws(
    () => buildObjectivePolicyReview(input),
    /INVALID_CONFIGURATION_REFERENCE/,
  );
});

test("OP-08: rechaza filas ambiguas de la matriz", () => {
  const input = fixture();

  input.matrix.matriz.push(structuredClone(input.matrix.matriz[0]));

  assert.throws(
    () => buildObjectivePolicyReview(input),
    /POLICY_ROW_MISSING_OR_AMBIGUOUS/,
  );
});

test("OP-09: no presenta running ni hibrido como soportados", () => {
  for (const objective of ["running", "hybrid"]) {
    const result = buildObjectivePolicyReview(fixture(objective));

    assert.equal(result.status, "OBJECTIVE_NOT_SUPPORTED_IN_THIS_BLOCK");
  }
});

test("OP-10: resultado determinista y sin mutar las entradas", () => {
  const input = fixture("cuerpo_griego");
  const original = structuredClone(input);

  const result = buildObjectivePolicyReview(input);

  assert.deepEqual(input, original);

  input.registry.proposals.reverse();

  assert.deepEqual(buildObjectivePolicyReview(input), result);
});

test("OP-11: no confunde bicicleta con carrera ni inventa cobertura aerobica", () => {
  const input = fixture("cuerpo_griego");

  input.requestedContextualNeeds = ["AEROBICO"];

  const result = buildObjectivePolicyReview(input);
  const aerobic = need(result, "AEROBICO");

  assert.equal(aerobic.required, true);
  assert.deepEqual(aerobic.candidates, []);
  assert.ok(
    result.missingRequiredProposals.includes("AEROBICO")
  );
});
