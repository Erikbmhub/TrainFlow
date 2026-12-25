import { buildDocumentaryConfigurationRegistry } from "../services/catalog-v2-configurations.domain.ts";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";

import { buildDocumentaryCatalog } from "../services/catalog-v2-documentary.domain.ts";

const repo = fileURLToPath(new URL("../../../", import.meta.url));

const root = process.argv[2]
  ? resolve(process.argv[2])
  : resolve(repo, "../Evorix-catalogo-v2-revision");

const cache = new Map();

function readBytes(file) {
  const fullPath = resolve(file);

  if (!cache.has(fullPath)) {
    cache.set(fullPath, readFileSync(fullPath));
  }

  return cache.get(fullPath);
}

function readJson(file) {
  return JSON.parse(readBytes(resolve(root, file)).toString("utf8"));
}

function resolveSource(reference) {
  const normalized = reference.replaceAll("\\", "/");
  const marker = "/Evorix-catalogo-v2-revision/";

  let relative = normalized;
  let base = root;

  if (normalized.includes(marker)) {
    relative = normalized.slice(normalized.lastIndexOf(marker) + marker.length);
  } else if (normalized.startsWith("backend/")) {
    base = repo;
  }

  assert.ok(
    !relative.includes(":") &&
      !relative.startsWith("/") &&
      !relative.split("/").includes(".."),
    `Referencia de fuente no admitida: ${reference}`,
  );

  return resolve(base, relative);
}

function checkManifest(manifest, label) {
  assert.ok(
    manifest &&
      typeof manifest === "object" &&
      Object.keys(manifest).length > 0,
    `Manifiesto ausente: ${label}`,
  );

  let verified = 0;

  for (const [reference, expected] of Object.entries(manifest)) {
    assert.match(expected, /^[a-f0-9]{64}$/i, `SHA-256 inválido: ${reference}`);

    const actual = createHash("sha256")
      .update(readBytes(resolveSource(reference)))
      .digest("hex");

    assert.equal(
      actual,
      expected.toLowerCase(),
      `Huella SHA-256 no coincidente: ${reference}`,
    );

    verified++;
  }

  return verified;
}

const input = {
  inventory: readJson("catalog-v2-inventory.json"),
  profiles: readJson("catalog-v2-profiles-draft.json"),
  exclusions: readJson(
    "review-c3.5.3/catalog-v2-preventive-exclusions-c3.5.3.json",
  ),
  references: readJson(
    "design-c3.6.1/catalog-v2-reference-candidates-c3.6.1.json",
  ),
  coreReview: readJson(
    "review-c3.6.2/catalog-v2-core-reference-review-c3.6.2.json",
  ),
  consolidation: readJson(
    "design-c3.6.3/catalog-v2-core-consolidation-c3.6.3.json",
  ),
};

const hashes = {
  exclusions: checkManifest(
    input.exclusions.referencia.sha256_fuentes,
    "C3.5.3",
  ),
  coreReview: checkManifest(
    input.coreReview.referencia.sha256_fuentes,
    "C3.6.2",
  ),
  consolidation: checkManifest(
    input.consolidation.trazabilidad.sha256_fuentes,
    "C3.6.3",
  ),
};

const original = structuredClone(input);
const result = buildDocumentaryCatalog(input);

assert.deepEqual(input, original);

assert.deepEqual(result.summary, {
  identities: 908,
  profiles: 908,
  automaticV1: 137,
  excluded: 39,
  preselected: 31,
  coreReviewed: 16,
  coreConditioned: 11,
  corePending: 5,
  complementary: 12,
  enabledV2: 0,
});

assert.equal(result.operationallyAuthorized, false);

assert.ok(
  result.entries.every((entry) => !entry.v2Eligible && !entry.sportsValidated),
);

const statuses = {};

for (const entry of result.entries) {
  statuses[entry.status] = (statuses[entry.status] ?? 0) + 1;
}

console.log("\n=== EVORIX: CATALOGO DOCUMENTAL V2 ===");

console.table(result.summary);

console.log("\n=== DISTRIBUCION DOCUMENTAL ===");
console.table(statuses);

console.log("\n=== HUELLAS SHA-256 VERIFICADAS ===");
console.table(hashes);

console.log(
  "\nComprobaciones de fuentes:",
  Object.values(hashes).reduce((a, b) => a + b, 0),
);

console.log("\nActivaciones V2: 0");
console.log("Autorizacion operativa: false");
console.log("Fuentes modificadas: no");

const registry = buildDocumentaryConfigurationRegistry(
  result.entries
);

assert.deepEqual(registry.summary, {
  identities: 908,
  proposals: 22,
  core: 11,
  complementary: 11,
  blocked: 886,
  operationallyAuthorized: 0
});

assert.equal(
  new Set(registry.proposals.map(
    (entry) => entry.configuration.id
  )).size,
  22
);

assert.ok(registry.proposals.every(
  (entry) =>
    entry.operationallyAuthorized === false &&
    entry.priority === null
));

console.log("\n=== CONFIGURACIONES DOCUMENTALES V2 ===");
console.table(registry.summary);

console.log("\nVALIDACION COMPLETADA");
