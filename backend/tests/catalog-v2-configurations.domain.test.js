import test from "node:test";
import assert from "node:assert/strict";

import {
  proposeDocumentaryConfiguration,
  buildDocumentaryConfigurationRegistry,
} from "../src/services/catalog-v2-configurations.domain.ts";

const press = "d586b5aa-c2f4-4cb5-8038-d10b03c3b763";
const goblet = "bd6fc10e-7e7a-4ad3-883e-b462c17a4622";
const pendingCore = "ff896ffe-c2c5-4037-82d1-fe8524d31d0a";
const lateral = "95d63886-d777-414e-b6fd-89a09f251b91";
const mobility = "ec45c21c-8c30-47b4-aec3-0ed2a1809199";

function entry(externalId, status = "CORE_CONDITIONED") {
  return {
    key: `kinetic:${externalId}`,
    status,
    sportsValidated: false,
    v2Eligible: false,
  };
}

test("CF-01: propone la configuracion exacta del press", () => {
  const result = proposeDocumentaryConfiguration(entry(press));

  assert.equal(result.status, "REVIEW_ONLY");
  assert.equal(result.configuration.id, "bench-press-barbell-flat");
  assert.equal(result.role, "CORE");
  assert.equal(result.operationallyAuthorized, false);
});

test("CF-02: no equipara goblet con kettlebell y mancuerna", () => {
  const result = proposeDocumentaryConfiguration(entry(goblet));

  assert.deepEqual(result.equipment, ["kettlebell"]);
  assert.ok(!result.equipment.includes("dumbbell"));
});

test("CF-03: conserva la exclusion preventiva", () => {
  const result = proposeDocumentaryConfiguration(
    entry(press, "PREVENTIVELY_EXCLUDED"),
  );

  assert.equal(result.status, "BLOCKED");
  assert.equal(result.reason, "PREVENTIVE_EXCLUSION");
});

test("CF-04: no habilita una referencia pendiente sin adenda", () => {
  const result = proposeDocumentaryConfiguration(entry(pendingCore, "CORE_PENDING"));

  assert.equal(result.status, "BLOCKED");
  assert.equal(result.reason, "CORE_REVIEW_PENDING");
});

test("CF-05: diferencia nucleo y complementos", () => {
  const result = proposeDocumentaryConfiguration(
    entry(lateral, "COMPLEMENTARY_REVIEW"),
  );

  assert.equal(result.role, "COMPLEMENT");
  assert.equal(result.status, "REVIEW_ONLY");
});

test("CF-06: no convierte una propuesta en prioridad aprobada", () => {
  const result = proposeDocumentaryConfiguration(entry(press));

  assert.equal(result.priority, null);
  assert.equal(result.operationallyAuthorized, false);
  assert.ok(result.requiredVerification.includes("accredited_assessment"));
});

test("CF-07: bloquea complementos diferidos sin configuracion", () => {
  const result = proposeDocumentaryConfiguration(
    entry(mobility, "COMPLEMENTARY_REVIEW"),
  );

  assert.equal(result.status, "BLOCKED");
  assert.equal(result.reason, "NO_CONFIGURATION_DEFINED");
});

test("CF-08: rechaza estados operativos no autorizados", () => {
  const input = entry(press);
  input.v2Eligible = true;

  assert.throws(
    () => proposeDocumentaryConfiguration(input),
    /UNEXPECTED_OPERATIONAL_STATUS/,
  );
});

test("CF-09: el registro es determinista y conserva las entradas", () => {
  const entries = [
    entry(press),
    entry(goblet),
    entry(lateral, "COMPLEMENTARY_REVIEW"),
    entry(pendingCore, "CORE_PENDING"),
  ];

  const original = structuredClone(entries);

  const result = buildDocumentaryConfigurationRegistry(entries);

  assert.deepEqual(entries, original);

  assert.deepEqual(
    buildDocumentaryConfigurationRegistry([...entries].reverse()),
    result,
  );

  assert.deepEqual(result.summary, {
    identities: 4,
    proposals: 3,
    core: 2,
    complementary: 1,
    blocked: 1,
    operationallyAuthorized: 0,
  });
});

test("CF-10: rechaza duplicados y clasificaciones incorrectas", () => {
  assert.throws(
    () => buildDocumentaryConfigurationRegistry([entry(press), entry(press)]),
    /DUPLICATE_CONFIGURATION_IDENTITY/,
  );

  const result = proposeDocumentaryConfiguration(
    entry(press, "COMPLEMENTARY_REVIEW"),
  );

  assert.equal(result.status, "BLOCKED");
  assert.equal(result.reason, "DOCUMENTARY_STATUS_MISMATCH");
});


test("CF-11: rumano con barra conserva su configuracion y carga total", () => {
  const result = proposeDocumentaryConfiguration(
    entry("15f4d417-d0fc-4e5d-b274-2f83a89f1c68", "CORE_PENDING")
  );

  assert.equal(result.status, "REVIEW_ONLY");

  assert.equal(
    result.configuration.id,
    "barbell-romanian-deadlift-bilateral"
  );

  assert.equal(result.configuration.version, "c3.10.1-draft-1");
  assert.equal(result.reviewAddendum.reference, "C3.10.1-RDL-BB-01");
  assert.equal(result.reviewAddendum.recordingBasis, "external_total");
  assert.equal(result.priority, null);
  assert.equal(result.operationallyAuthorized, false);
});

test("CF-12: rumano con mancuernas conserva su registro por implemento", () => {
  const result = proposeDocumentaryConfiguration(
    entry("27ce438e-60db-4128-8f39-f85025cab1b7", "DOCUMENTARY_ONLY")
  );

  assert.equal(result.status, "REVIEW_ONLY");

  assert.equal(
    result.configuration.id,
    "dumbbell-romanian-deadlift-bilateral"
  );

  assert.equal(result.reviewAddendum.recordingBasis, "per_implement");
  assert.equal(result.operationallyAuthorized, false);
});

test("CF-13: las adendas no anulan exclusiones preventivas", () => {
  for (const id of ["15f4d417-d0fc-4e5d-b274-2f83a89f1c68", "27ce438e-60db-4128-8f39-f85025cab1b7"]) {
    const result = proposeDocumentaryConfiguration(
      entry(id, "PREVENTIVELY_EXCLUDED")
    );

    assert.equal(result.status, "BLOCKED");
    assert.equal(result.reason, "PREVENTIVE_EXCLUSION");
  }
});
