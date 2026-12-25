import { documentaryConfigurationDefinitions } from "../data/catalog-v2/configuration-definitions.ts";

type DocumentaryEntry = Readonly<{
  key: string;
  status: string;
  sportsValidated: boolean;
  v2Eligible: boolean;
}>;

export function proposeDocumentaryConfiguration(entry: DocumentaryEntry) {
  if (entry.sportsValidated || entry.v2Eligible) {
    throw new Error("UNEXPECTED_OPERATIONAL_STATUS");
  }

  const blocked = (reason: string) => ({
    status: "BLOCKED" as const,
    identityId: entry.key,
    reason,
    operationallyAuthorized: false as const,
  });

  if (entry.status === "PREVENTIVELY_EXCLUDED") {
    return blocked("PREVENTIVE_EXCLUSION");
  }

  const definition = documentaryConfigurationDefinitions.find(
    (item) => entry.key === `kinetic:${item.externalId}`,
  );

  if (
    entry.status === "CORE_PENDING" &&
    definition?.reviewAddendum?.previousStatus !== "CORE_PENDING"
  ) {
    return blocked("CORE_REVIEW_PENDING");
  }

  if (!definition) {
    return blocked("NO_CONFIGURATION_DEFINED");
  }

  const expectedStatus =
    definition.reviewAddendum?.previousStatus ??
    (definition.role === "CORE"
      ? "CORE_CONDITIONED"
      : "COMPLEMENTARY_REVIEW");

  if (entry.status !== expectedStatus) {
    return blocked("DOCUMENTARY_STATUS_MISMATCH");
  }

  return {
    status: "REVIEW_ONLY" as const,
    identityId: entry.key,
    configuration: {
      id: definition.configurationId,
      version:
      definition.configurationVersion ?? "c3.9.3-draft-1",
    },
    role: definition.role,
    ...(definition.reviewAddendum ? {
      reviewAddendum: {
        ...definition.reviewAddendum,
        sourceRefs: [...definition.reviewAddendum.sourceRefs],
        conditions: [...definition.reviewAddendum.conditions]
      }
    } : {}),
    equipment: [...definition.equipment],
    requiredVerification: [
      "catalog_review",
      "context_check",
      "accredited_assessment",
      "recording_contract",
    ] as const,
    priority: null,
    operationallyAuthorized: false as const,
  };
}

export function buildDocumentaryConfigurationRegistry(
  entries: readonly DocumentaryEntry[],
) {
  const keys = new Set<string>();

  for (const entry of entries) {
    if (keys.has(entry.key)) {
      throw new Error(`DUPLICATE_CONFIGURATION_IDENTITY:${entry.key}`);
    }

    keys.add(entry.key);
  }

  const results = [...entries]
    .sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0))
    .map(proposeDocumentaryConfiguration);

  const proposals = results.filter((entry) => entry.status === "REVIEW_ONLY");

  const blocked = results.filter((entry) => entry.status === "BLOCKED");

  return {
    proposals,
    blocked,
    summary: {
      identities: entries.length,
      proposals: proposals.length,
      core: proposals.filter((entry) => entry.role === "CORE").length,
      complementary: proposals.filter((entry) => entry.role === "COMPLEMENT")
        .length,
      blocked: blocked.length,
      operationallyAuthorized: 0,
    },
  };
}
