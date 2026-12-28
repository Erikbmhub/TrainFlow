import { auditRegionalCandidates } from "../services/sport-regional-review.domain.ts";
import { buildObjectivePolicyReview } from "../services/sport-objective-policy-review.domain.ts";
import { objectiveReviewLinks } from "../data/catalog-v2/objective-review-links.ts";
import { buildDocumentaryConfigurationRegistry } from "../services/catalog-v2-configurations.domain.ts";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";

import { buildDocumentaryCatalog } from "../services/catalog-v2-documentary.domain.ts";
import { resolveSportPolicy } from "../services/sport-policy-resolution.domain.ts";
import { prepareSportCandidates } from "../services/sport-candidate-preparation.domain.ts";

const repo = fileURLToPath(new URL("../../../", import.meta.url));

const args = process.argv.slice(2);
const sourcePath = args.find((argument) => argument !== "--d1");
const root = sourcePath
  ? resolve(sourcePath)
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
  proposals: 24,
  core: 13,
  complementary: 11,
  blocked: 884,
  operationallyAuthorized: 0
});

assert.equal(
  new Set(registry.proposals.map(
    (entry) => entry.configuration.id
  )).size, 24
);

assert.ok(registry.proposals.every(
  (entry) =>
    entry.operationallyAuthorized === false &&
    entry.priority === null
));

console.log("\n=== CONFIGURACIONES DOCUMENTALES V2 ===");
console.table(registry.summary);


const matrix = JSON.parse(
  readBytes(resolve(
    repo,
    "docs/catalogo-v2/matriz-cobertura-y-aceptacion-c3.7.2.json"
  )).toString("utf8")
);

assert.equal(objectiveReviewLinks.length, 21);

const knownLinks = new Set();

for (const link of objectiveReviewLinks) {
  assert.ok(registry.proposals.some(
    (entry) =>
      entry.configuration.id === link.configurationId
  ));

  assert.ok(Object.hasOwn(matrix.necesidades, link.needId));

  const key = JSON.stringify([
    link.configurationId,
    link.needId
  ]);

  assert.ok(!knownLinks.has(key));
  knownLinks.add(key);
}

const reviews = [];
const linkedConfigurations = new Set();

for (const objective of [
  "strength", "hypertrophy", "cuerpo_griego"
]) {
  for (const level of [
    "beginner", "intermediate", "expert"
  ]) {
    const review = buildObjectivePolicyReview({
      objective,
      level,
      matrix,
      registry
    });

    assert.equal(review.status, "DOCUMENTARY_REVIEW");
    assert.equal(review.operationallyAuthorized, false);

    assert.deepEqual(
      review.missingRequiredProposals,
      []
    );

    for (const need of review.needs) {
      for (const candidate of need.candidates) {
        assert.equal(candidate.priority, null);
        assert.equal(candidate.eligibility, "PENDING_REVIEW");

        linkedConfigurations.add(
          candidate.configuration.id
        );
      }
    }

    const regional = auditRegionalCandidates(review);

    assert.equal(regional.sportingCoverageAccredited, false);
    assert.equal(regional.operationallyAuthorized, false);

    if (objective === "hypertrophy" ||
        objective === "cuerpo_griego") {
      assert.deepEqual(regional.missingRegions, []);
    }

    reviews.push({
      regionalProposals: 13 - regional.missingRegions.length,
      regionalMissing: regional.missingRegions.join(", ") || "Ninguna documental",
      objective,
      level,
      required: review.needs.filter(
        (need) => need.required
      ).length,
      missing: review.missingRequiredProposals.join(", ")
        || "Ninguna documental",
      authorized: false
    });
  }
}

assert.equal(reviews.length, 9);
assert.equal(linkedConfigurations.size, 21);

console.log("\n=== POLITICAS DEPORTIVAS V2 ===");
console.table(reviews);

console.log(
  "Configuraciones vinculadas:",
  linkedConfigurations.size
);

console.log("Autorizaciones operativas: 0");

if (args.includes("--d1")) {
  const policy = resolveSportPolicy({
    objective: "cuerpo_griego", level: "intermediate", phase: "habitual",
    profile: { kind: "neutral" }, sessions: 4, minutes: 60,
  }, matrix);
  assert.equal(policy.status, "POLICY_RESOLVED");

  const inventoryRevision = createHash("sha256").update(readBytes(resolve(root, "catalog-v2-inventory.json"))).digest("hex");
  const exclusionsRevision = createHash("sha256").update(JSON.stringify(input.exclusions)).digest("hex");
  const configurationsRevision = createHash("sha256").update(JSON.stringify(registry.proposals)).digest("hex");
  // Snapshot of the local audit, NOT of a gym or athlete. The hash identifies
  // the source checked, not an approved revision of a sporting identity.
  const snapshot = {
    snapshotRef: `d1-documentary:${inventoryRevision}`,
    scope: { contextRef: "d1-local-audit", objectiveId: policy.prescription.objective, levelId: policy.documentaryNeeds.level },
    policy: policy.prescription.key,
    catalogRevision: inventoryRevision, exclusionsRevision, configurationsRevision,
    equipmentRevision: "not-supplied", evidenceRevision: "not-supplied",
  };
  const at = Date.now();
  const prepared = prepareSportCandidates(policy, registry, {
    validity: { snapshot, evaluatedAt: at, validUntil: at + 1 },
    current: snapshot, at,
    facts: {
      snapshotRef: snapshot.snapshotRef, scope: "SYNTHETIC_ONLY",
      identityVersions: {}, excludedIdentityIds: [], evidence: [],
    },
  });
  if (prepared.status === "CANDIDATES_NOT_PREPARED") {
    throw new Error(`D.1: preparacion incoherente: ${JSON.stringify(prepared.diagnostics)}`);
  }
  const byIdentity = new Map(result.entries.map((entry) => [entry.key, entry]));
  const shortlist = [
    "bench-press-barbell-flat", "seated-row-low-cable", "lat-pulldown-wide-grip", "seated-dumbbell-press",
    "leg-press-machine", "hip-thrust-barbell-bench", "seated-leg-curl", "standing-calf-raise",
    "low-cable-biceps-curl", "cable-triceps-pushdown", "cable-pallof-press",
  ];
  const regional = auditRegionalCandidates(prepared.review);
  console.log("\n=== D.1: PREPARACION LOCAL NO OPERATIVA ===");
  console.table(shortlist.map((configurationId) => {
    const proposal = registry.proposals.find(({ configuration }) => configuration.id === configurationId);
    assert.ok(proposal, `Sin configuracion documental D.1: ${configurationId}`);
    const entry = byIdentity.get(proposal.identityId);
    assert.ok(entry, `Sin identidad de catalogo D.1: ${proposal.identityId}`);
    return {
      exercise: entry.name, identity: entry.key, configuration: configurationId,
      version: proposal.configuration.version, status: entry.status, equipmentRequired: proposal.equipment.join(", "),
      documentaryRegions: regional.regions.filter(({ candidates }) =>
        candidates.some((candidate) => candidate.configurationId === configurationId)).map(({ region }) => region).join(", "),
    };
  }));
  console.log("Preparador V2:", prepared.status);
  console.log("Necesidades obligatorias sin oferta:", prepared.diagnostics
    .filter(({ code }) => code === "REQUIRED_EXPERIMENTAL_OFFER_MISSING").map(({ needId }) => needId).join(", "));
  console.log("Ofertas verificadas:", prepared.options.reduce((total, { relations }) =>
    total + relations.reduce((count, { offers }) => count + offers.length, 0), 0));
  console.log("Diagnosticos V2:", [...new Set(prepared.diagnostics.map(({ code }) => code))].sort().join(", "));
  console.log("Cobertura y frecuencia deportivas acreditadas:", regional.sportingCoverageAccredited,
    regional.frequencyAccredited);
  console.log("Asignacion no iniciada: sin inventario acreditado, agenda/equipo por franja ni recuperacion verificable.");
}

console.log("\nVALIDACION COMPLETADA");
