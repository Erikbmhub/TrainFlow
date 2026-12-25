type Row = Record<string, unknown>;

export interface DocumentaryCatalogInput {
  inventory: unknown;
  profiles: unknown;
  exclusions: unknown;
  references: unknown;
  coreReview: unknown;
  consolidation: unknown;
}

function record(value: unknown): Row {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error("INVALID_DOCUMENTARY_RECORD");
  }

  return value as Row;
}

function list(value: unknown): unknown[] {
  if (!Array.isArray(value)) {
    throw new Error("INVALID_DOCUMENTARY_LIST");
  }

  return value;
}

function requiredString(value: unknown): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error("INVALID_DOCUMENTARY_IDENTITY");
  }

  return value;
}

function boolean(value: unknown): boolean {
  if (typeof value !== "boolean") {
    throw new Error("INVALID_DOCUMENTARY_FLAG");
  }

  return value;
}

function requireDisabled(value: unknown): void {
  if (value !== false) {
    throw new Error("UNAUTHORIZED_V2_ACTIVATION");
  }
}

function index(
  values: unknown,
  keyOf: (row: Row) => string = (row) => requiredString(row.key),
): Map<string, Row> {
  const result = new Map<string, Row>();

  for (const value of list(values)) {
    const row = record(value);
    const key = keyOf(row);

    if (result.has(key)) {
      throw new Error(`DUPLICATE_DOCUMENTARY_IDENTITY:${key}`);
    }

    result.set(key, row);
  }

  return result;
}

function requireKnownKeys(
  records: Map<string, Row>,
  master: Map<string, Row>,
): void {
  for (const key of records.keys()) {
    if (!master.has(key)) {
      throw new Error(`UNKNOWN_DOCUMENTARY_IDENTITY:${key}`);
    }
  }
}

function requireSameKeys(
  first: Map<string, Row>,
  second: Map<string, Row>,
): void {
  if (
    first.size !== second.size ||
    [...first.keys()].some((key) => !second.has(key))
  ) {
    throw new Error("DOCUMENTARY_IDENTITY_SET_MISMATCH");
  }
}

export function buildDocumentaryCatalog(input: DocumentaryCatalogInput) {
  const inventory = index(record(input.inventory).records);
  const profiles = index(record(input.profiles).profiles);
  const exclusions = index(record(input.exclusions).exclusiones);

  const references = index(record(input.references).candidatos);

  const coreReview = index(record(input.coreReview).resultados, (row) =>
    requiredString(record(row.identidad).key),
  );

  const consolidation = record(input.consolidation);
  const core = record(consolidation.nucleo);

  const conditioned = index(core.condicionadas);
  const pending = index(core.pendientes_con_contraste);
  const complements = index(consolidation.complementos);

  requireSameKeys(inventory, profiles);

  for (const group of [
    exclusions,
    references,
    coreReview,
    conditioned,
    pending,
    complements,
  ]) {
    requireKnownKeys(group, inventory);
  }

  const classifiedCore = new Map(conditioned);

  for (const [key, row] of pending) {
    if (classifiedCore.has(key)) {
      throw new Error(`CONFLICTING_CORE_CLASSIFICATION:${key}`);
    }

    classifiedCore.set(key, row);
  }

  requireSameKeys(classifiedCore, coreReview);
  requireKnownKeys(classifiedCore, references);
  requireKnownKeys(complements, references);

  for (const key of complements.keys()) {
    if (classifiedCore.has(key)) {
      throw new Error(`CONFLICTING_CORE_CLASSIFICATION:${key}`);
    }
  }

  for (const row of references.values()) {
    requireDisabled(row.automatico_v2);
  }

  for (const row of coreReview.values()) {
    requireDisabled(record(row.decision).elegibilidad_automatica_v2);
  }

  for (const group of [conditioned, pending, complements]) {
    for (const row of group.values()) {
      requireDisabled(row.automatico_v2);
    }
  }

  const entries = [...inventory.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([key, row]) => {
      const profile = profiles.get(key)!;
      const review = record(profile.review);

      requireDisabled(row.v2_eligible);
      requireDisabled(review.v2_eligible);

      if (boolean(review.sports_validated)) {
        throw new Error(`UNEXPECTED_SPORTS_VALIDATION:${key}`);
      }

      for (const field of ["source", "external_id", "slug"]) {
        const original = requiredString(row[field]);

        if (original !== requiredString(profile[field])) {
          throw new Error(`DOCUMENTARY_IDENTITY_MISMATCH:${key}:${field}`);
        }
      }

      const status = exclusions.has(key)
        ? "PREVENTIVELY_EXCLUDED"
        : pending.has(key)
          ? "CORE_PENDING"
          : conditioned.has(key)
            ? "CORE_CONDITIONED"
            : complements.has(key)
              ? "COMPLEMENTARY_REVIEW"
              : references.has(key)
                ? "PRESELECTED"
                : "DOCUMENTARY_ONLY";

      return {
        key,
        source: requiredString(row.source),
        externalId: requiredString(row.external_id),
        slug: requiredString(row.slug),
        name: requiredString(row.catalog_name),
        automaticV1: boolean(row.automatic_v1),
        legacyV1: boolean(row.legacy_v1),
        status,
        sportsValidated: false as const,
        v2Eligible: false as const,
      };
    });

  return {
    entries,
    operationallyAuthorized: false as const,
    summary: {
      identities: entries.length,
      profiles: profiles.size,
      automaticV1: entries.filter((entry) => entry.automaticV1).length,
      excluded: exclusions.size,
      preselected: references.size,
      coreReviewed: coreReview.size,
      coreConditioned: conditioned.size,
      corePending: pending.size,
      complementary: complements.size,
      enabledV2: 0,
    },
  };
}
