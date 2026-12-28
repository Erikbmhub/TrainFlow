import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  previewCatalogMicrocycle,
} from "./catalog-v2-preview.fixture.js";

const source = new URL(
  "../../../../Evorix-catalogo-v2-revision/",
  import.meta.url
);

const read = (file) =>
  JSON.parse(
    readFileSync(new URL(file, source), "utf8")
  );

const inventory = read("catalog-v2-inventory.json");

const exclusions = read(
  "review-c3.5.3/catalog-v2-preventive-exclusions-c3.5.3.json"
);

const names = new Map(
  inventory.records.map(
    (entry) => [entry.key, entry.catalog_name]
  )
);

const excludedIdentityIds = exclusions.exclusiones.map(
  (entry) => entry.key
);

assert.equal(names.size, 908);
assert.equal(new Set(excludedIdentityIds).size, 39);

const scenarios = [
  ["FUERZA", {
    objective: "strength",
    kind: "custom",
  }],
  ["HIPERTROFIA", {
    objective: "hypertrophy",
    kind: "custom",
  }],
  ["CUERPO GRIEGO - MASCULINO", {
    objective: "cuerpo_griego",
    kind: "male",
  }],
  ["CUERPO GRIEGO - FEMENINO", {
    objective: "cuerpo_griego",
    kind: "female",
  }],
  ["CUERPO GRIEGO - NEUTRO", {
    objective: "cuerpo_griego",
    kind: "custom",
  }],
];

const weekdays = [
  "", "Lunes", "Martes", "Miercoles",
  "Jueves", "Viernes", "Sabado", "Domingo",
];

console.log("EVORIX - PRIMEROS MICROCICLOS EXPERIMENTALES");
console.log("NO AUTORIZADOS PARA ENTRENAMIENTO REAL");
console.log("Identidades:", names.size);
console.log("Exclusiones reales:", excludedIdentityIds.length);

for (const [label, options] of scenarios) {
  console.log("\n============================================");
  console.log(label);
  console.log("============================================");

  const result = previewCatalogMicrocycle({
    ...options,
    excludedIdentityIds,
    minutes: 90,
    calendarDays: [1, 2, 4, 6],
    complementarySetBudget: 8,
  });

  console.log("Estado:", result.status);
  assert.equal(result.operationallyAuthorized, false);
  assert.equal(result.persistableAsPlan, false);

  if (result.status !== "SYNTHETIC_DRAFT") {
    console.dir(result, { depth: 5 });
    throw new Error(`No se reprodujo el escenario de referencia: ${label}`);
  }

  assert.equal(result.validation.completeness.status, "COMPLETE");

  for (const entry of result.allocation) {
    const [identityId] = JSON.parse(entry.candidateKey);

    assert.ok(names.has(identityId));

    assert.ok(
      !excludedIdentityIds.includes(identityId)
    );
  }

  const week = result.draft.weeks[0];

  for (const [index, session] of week.sessions.entries()) {
    console.log(
      `\nA${index + 1} - ${weekdays[session.day]}`
    );

    const rows = [];

    for (const block of session.blocks) {
      const exercises =
        block.method === "straight"
          ? [block.exercise]
          : block.components;

      for (const exercise of exercises) {
        const allocation = result.allocation.find(
          (entry) => entry.occurrenceId === exercise.occurrence.id
        );

        assert.ok(allocation);

        const [identityId, , configurationId] =
          JSON.parse(allocation.candidateKey);

        rows.push({
          ejercicio: names.get(identityId),
          configuracion: configurationId,
          estimulo: exercise.needId.split(":").at(-1),
          series: exercise.sets.length,
          reps:
            exercise.method === "resistance"
              ? `${exercise.repetitions.min}-${exercise.repetitions.max}`
              : `${exercise.sets[0].workSeconds} s`,
          descanso_s: block.betweenRoundsSeconds,
          RPE: exercise.targetRpe?.value ?? "-",
        });
      }
    }

    console.table(rows);
  }

  console.log("\n=== PRESUPUESTO TEMPORAL ===");
  console.table(result.validation.weeks[0].budgets);
  console.log("Unidades de trabajo por método:", result.validation.weeks[0].workByMethod);

  console.log("\n=== VOLUMEN REGIONAL ===");
  console.table(result.validation.weeks[0].volume);

  console.log("\n=== FRECUENCIA ===");
  console.table(
    result.validation.weeks[0].volume.map((entry) => ({
      region: entry.region,
      dias: entry.exposureDays.join(", "),
      frecuencia: entry.exposureDays.length,
      seriesDirectas: entry.directSets,
      diasFuncionales: entry.functionalDays.join(", "),
      seriesFuncionales: entry.functionalSets,
    }))
  );

  console.log("\n=== EMPHASIS Y LIMITACIONES ===");
  console.dir({
    missingEmphasis: result.missingEmphasis,
    complementarySets: result.complementarySets,
    sportingFeasibility: result.validation.sportingFeasibility,
    completeness: result.validation.completeness.status,
    criteria: result.validation.completeness.weeks[0].criteria
      .filter(({ status }) => status !== "SATISFIED"),
    notices: { compositor: result.notices, validador: result.validation.notices },
    persistableAsPlan: result.persistableAsPlan,
    operationallyAuthorized: result.operationallyAuthorized,
  }, { depth: 5 });
}
