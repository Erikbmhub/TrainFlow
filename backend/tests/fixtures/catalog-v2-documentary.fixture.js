import { readFileSync } from "node:fs";
import { documentaryConfigurationDefinitions } from "../../src/data/catalog-v2/configuration-definitions.ts";
import { buildDocumentaryConfigurationRegistry } from "../../src/services/catalog-v2-configurations.domain.ts";

export const matrix = JSON.parse(readFileSync(new URL(
  "../../../docs/catalogo-v2/matriz-cobertura-y-aceptacion-c3.7.2.json", import.meta.url,
), "utf8"));

// Documentary facts for ordinary tests; no dependency on the external inventory.
// The catalogue checker independently verifies the actual 908 records.
export const registry = buildDocumentaryConfigurationRegistry(documentaryConfigurationDefinitions.map((definition) => ({
  key: `kinetic:${definition.externalId}`,
  status: definition.reviewAddendum?.previousStatus
    ?? (definition.role === "CORE" ? "CORE_CONDITIONED" : "COMPLEMENTARY_REVIEW"),
  sportsValidated: false,
  v2Eligible: false,
})));
