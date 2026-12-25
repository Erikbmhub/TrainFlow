import test from "node:test";
import assert from "node:assert/strict";

import {
  auditRegionalCandidates
} from "../src/services/sport-regional-review.domain.ts";

import {
  regionalAuditIds
} from "../src/data/catalog-v2/regional-review-definitions.ts";

import {
  documentaryConfigurationDefinitions
} from "../src/data/catalog-v2/configuration-definitions.ts";

function candidate(id, roles = ["volume"]) {
  const definition = documentaryConfigurationDefinitions.find(
    (entry) => entry.configurationId === id
  );

  return {
    identityId: `kinetic:${definition.externalId}`,
    configuration: {
      id,
      version:
        definition.configurationVersion ?? "c3.9.3-draft-1"
    },
    proposedRoles: roles,
    priority: null,
    eligibility: "PENDING_REVIEW"
  };
}

function fixture(candidates) {
  return {
    status: "DOCUMENTARY_REVIEW",
    objective: "cuerpo_griego",
    level: "intermediate",
    operationallyAuthorized: false,
    needs: [{
      needId: "fixture-need",
      kind: "required",
      required: true,
      candidates
    }]
  };
}

function region(result, id) {
  return result.regions.find((entry) => entry.region === id);
}

test("RG-01: diferencia las trece regiones principales", () => {
  const result = auditRegionalCandidates(fixture([]));

  assert.equal(regionalAuditIds.length, 13);
  assert.equal(result.missingRegions.length, 13);
  assert.equal(result.regions.length, 14);
});

test("RG-02: diferencia los tres haces del deltoides", () => {
  const result = auditRegionalCandidates(fixture([
    candidate("seated-dumbbell-press"),
    candidate("dumbbell-lateral-raise"),
    candidate("reverse-fly-machine")
  ]));

  for (const id of [
    "anterior-deltoid",
    "lateral-deltoid",
    "posterior-deltoid"
  ]) {
    assert.equal(region(result, id).candidates.length, 1);
  }
});

test("RG-03: el press de banca no acredita brazos ni hombros secundarios", () => {
  const result = auditRegionalCandidates(fixture([
    candidate("bench-press-barbell-flat")
  ]));

  assert.equal(region(result, "chest").candidates.length, 1);
  assert.equal(region(result, "triceps").candidates.length, 0);
  assert.equal(region(result, "anterior-deltoid").candidates.length, 0);
});

test("RG-04: diferencia tronco funcional de volumen muscular", () => {
  const result = auditRegionalCandidates(fixture([
    candidate("forearm-plank-floor", ["functional"]),
    candidate("cable-pallof-press", ["functional"])
  ]));

  assert.equal(region(result, "trunk").candidates.length, 2);

  assert.ok(region(result, "trunk").candidates.every(
    (entry) => entry.intent === "functional"
  ));
});

test("RG-05: no asimila abduccion de cadera a extension de cadera", () => {
  const result = auditRegionalCandidates(fixture([
    candidate("machine-hip-abduction")
  ]));

  assert.equal(region(result, "hip-abductors").candidates.length, 1);
  assert.equal(region(result, "glutes").candidates.length, 0);
});

test("RG-06: no duplica una configuracion presente en varias necesidades", () => {
  const input = fixture([
    candidate("bench-press-barbell-flat")
  ]);

  input.needs.push(structuredClone(input.needs[0]));

  assert.equal(
    region(auditRegionalCandidates(input), "chest").candidates.length,
    1
  );
});

test("RG-07: una necesidad contextual no solicitada no acredita cobertura", () => {
  const input = fixture([
    candidate("barbell-romanian-deadlift-bilateral")
  ]);

  input.needs[0].kind = "contextual";
  input.needs[0].required = false;

  assert.equal(
    region(auditRegionalCandidates(input), "hamstrings").candidates.length,
    0
  );
});

test("RG-08: configura ambas variantes de rumano como propuestas independientes", () => {
  const result = auditRegionalCandidates(fixture([
    candidate("barbell-romanian-deadlift-bilateral"),
    candidate("dumbbell-romanian-deadlift-bilateral")
  ]));

  assert.equal(region(result, "hamstrings").candidates.length, 2);
  assert.equal(result.sportingCoverageAccredited, false);
  assert.equal(result.frequencyAccredited, false);
  assert.equal(result.operationallyAuthorized, false);
});

test("RG-09: rechaza el traslado de una configuracion a otra identidad", () => {
  const input = fixture([
    candidate("bench-press-barbell-flat")
  ]);

  input.needs[0].candidates[0].identityId = "incorrecta";

  assert.throws(
    () => auditRegionalCandidates(input),
    /REGIONAL_CONFIGURATION_MISMATCH/
  );
});

test("RG-10: conserva determinismo y no altera los datos de entrada", () => {
  const input = fixture([
    candidate("bench-press-barbell-flat"),
    candidate("push-up-floor")
  ]);

  const original = structuredClone(input);
  const result = auditRegionalCandidates(input);

  assert.deepEqual(input, original);

  input.needs[0].candidates.reverse();

  assert.deepEqual(
    auditRegionalCandidates(input),
    result
  );
});
