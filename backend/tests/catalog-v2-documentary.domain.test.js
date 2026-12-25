import test from "node:test";
import assert from "node:assert/strict";

import { buildDocumentaryCatalog } from "../src/services/catalog-v2-documentary.domain.ts";

function fixture() {
  const records = ["press", "hinge", "excluded", "lateral"].map((key) => ({
    key,
    source: "fixture",
    external_id: key,
    slug: key,
    catalog_name: key,
    automatic_v1: key === "press",
    legacy_v1: false,
    v2_eligible: false,
  }));

  const profiles = records.map((row) => ({
    key: row.key,
    source: row.source,
    external_id: row.external_id,
    slug: row.slug,
    review: {
      sports_validated: false,
      v2_eligible: false,
    },
  }));

  const candidate = (key) => ({
    key,
    automatico_v2: false,
  });

  return {
    inventory: { records },
    profiles: { profiles },
    exclusions: {
      exclusiones: [{ key: "excluded" }],
    },
    references: {
      candidatos: [
        candidate("press"),
        candidate("hinge"),
        candidate("lateral"),
      ],
    },
    coreReview: {
      resultados: ["press", "hinge"].map((key) => ({
        identidad: { key },
        decision: {
          elegibilidad_automatica_v2: false,
        },
      })),
    },
    consolidation: {
      nucleo: {
        condicionadas: [candidate("press")],
        pendientes_con_contraste: [candidate("hinge")],
      },
      complementos: [candidate("lateral")],
    },
  };
}

test("DC-01: conserva las identidades y los recuentos documentales", () => {
  const result = buildDocumentaryCatalog(fixture());

  assert.deepEqual(result.summary, {
    identities: 4,
    profiles: 4,
    automaticV1: 1,
    excluded: 1,
    preselected: 3,
    coreReviewed: 2,
    coreConditioned: 1,
    corePending: 1,
    complementary: 1,
    enabledV2: 0,
  });
});

test("DC-02: no permite activar ejercicios V2", () => {
  const input = fixture();
  const result = buildDocumentaryCatalog(input);

  assert.equal(result.operationallyAuthorized, false);

  assert.ok(
    result.entries.every(
      (entry) => !entry.v2Eligible && !entry.sportsValidated,
    ),
  );

  input.inventory.records[0].v2_eligible = true;

  assert.throws(
    () => buildDocumentaryCatalog(input),
    /UNAUTHORIZED_V2_ACTIVATION/,
  );
});

test("DC-03: conserva la exclusion preventiva", () => {
  const result = buildDocumentaryCatalog(fixture());

  assert.equal(
    result.entries.find(({ key }) => key === "excluded").status,
    "PREVENTIVELY_EXCLUDED",
  );
});

test("DC-04: rechaza identidades duplicadas", () => {
  for (const field of ["inventory", "profiles", "exclusions"]) {
    const input = fixture();

    const records =
      field === "inventory"
        ? input.inventory.records
        : field === "profiles"
          ? input.profiles.profiles
          : input.exclusions.exclusiones;

    records.push(structuredClone(records[0]));

    assert.throws(
      () => buildDocumentaryCatalog(input),
      /DUPLICATE_DOCUMENTARY_IDENTITY/,
    );
  }
});

test("DC-05: rechaza identidades sin perfil correspondiente", () => {
  const input = fixture();

  input.profiles.profiles.pop();

  assert.throws(
    () => buildDocumentaryCatalog(input),
    /DOCUMENTARY_IDENTITY_SET_MISMATCH/,
  );
});

test("DC-06: rechaza exclusiones sin identidad conocida", () => {
  const input = fixture();

  input.exclusions.exclusiones.push({
    key: "unknown",
  });

  assert.throws(
    () => buildDocumentaryCatalog(input),
    /UNKNOWN_DOCUMENTARY_IDENTITY/,
  );
});

test("DC-07: rechaza discrepancias de identidad entre fuentes", () => {
  const input = fixture();

  input.profiles.profiles[0].external_id = "other-id";

  assert.throws(
    () => buildDocumentaryCatalog(input),
    /DOCUMENTARY_IDENTITY_MISMATCH/,
  );
});

test("DC-08: rechaza clasificaciones contradictorias", () => {
  const input = fixture();

  input.consolidation.nucleo.pendientes_con_contraste.push({
    key: "press",
    automatico_v2: false,
  });

  assert.throws(
    () => buildDocumentaryCatalog(input),
    /CONFLICTING_CORE_CLASSIFICATION/,
  );
});

test("DC-09: la exclusion prevalece sobre la candidatura", () => {
  const input = fixture();

  input.exclusions.exclusiones.push({
    key: "press",
  });

  const result = buildDocumentaryCatalog(input);

  assert.equal(
    result.entries.find(({ key }) => key === "press").status,
    "PREVENTIVELY_EXCLUDED",
  );

  assert.equal(result.summary.enabledV2, 0);
});

test("DC-10: resultado determinista y sin mutar las fuentes", () => {
  const input = fixture();
  const original = structuredClone(input);

  const result = buildDocumentaryCatalog(input);

  assert.deepEqual(input, original);

  input.inventory.records.reverse();
  input.profiles.profiles.reverse();
  input.references.candidatos.reverse();

  assert.deepEqual(buildDocumentaryCatalog(input), result);
});
