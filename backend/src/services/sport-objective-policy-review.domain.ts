import type { Objective, Level } from "./sport-prescription.types.ts";

import type { buildDocumentaryConfigurationRegistry } from "./catalog-v2-configurations.domain.ts";

import {
  objectiveReviewLinks,
  type ReviewObjective,
} from "../data/catalog-v2/objective-review-links.ts";

import { documentaryConfigurationDefinitions } from "../data/catalog-v2/configuration-definitions.ts";

type Registry = ReturnType<typeof buildDocumentaryConfigurationRegistry>;

type ReviewInput = Readonly<{
  objective: Objective;
  level: Level;
  matrix: unknown;
  registry: Registry;
  requestedContextualNeeds?: readonly string[];
}>;

type Row = Record<string, unknown>;

function record(value: unknown): Row {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error("INVALID_POLICY_MATRIX");
  }

  return value as Row;
}

function strings(value: unknown): string[] {
  if (
    !Array.isArray(value) ||
    !value.every((item) => typeof item === "string" && item.trim())
  ) {
    throw new Error("INVALID_POLICY_NEEDS");
  }

  return [...value];
}

const matrixObjectives = {
  strength: "fuerza",
  hypertrophy: "hipertrofia",
  cuerpo_griego: "cuerpo_griego",
} as const;

const matrixLevels: Record<Level, string> = {
  beginner: "inicial",
  intermediate: "intermedio",
  expert: "experto",
};

export function buildObjectivePolicyReview(input: ReviewInput) {
  if (input.objective === "hybrid" || input.objective === "running") {
    return {
      status: "OBJECTIVE_NOT_SUPPORTED_IN_THIS_BLOCK" as const,
      operationallyAuthorized: false as const,
    };
  }

  const objective: ReviewObjective = input.objective;
  const matrix = record(input.matrix);

  if (matrix.bloque !== "C3.7.2" || !Array.isArray(matrix.matriz)) {
    throw new Error("INVALID_POLICY_MATRIX_VERSION");
  }

  const matches = matrix.matriz
    .map(record)
    .filter(
      (row) =>
        row.objetivo === matrixObjectives[objective] &&
        row.nivel === matrixLevels[input.level],
    );

  if (matches.length !== 1) {
    throw new Error("POLICY_ROW_MISSING_OR_AMBIGUOUS");
  }

  const row = matches[0];
  const knownNeeds = record(matrix.necesidades);

  const mandatory = strings(row.obligatorias);
  const complementary = strings(row.complementarias);
  const contextual = strings(row.contextuales);

  const all = [...mandatory, ...complementary, ...contextual];

  if (
    new Set(all).size !== all.length ||
    all.some((needId) => !Object.hasOwn(knownNeeds, needId))
  ) {
    throw new Error("INVALID_POLICY_NEED_CLASSIFICATION");
  }

  const requested = new Set(input.requestedContextualNeeds ?? []);

  for (const needId of requested) {
    if (!contextual.includes(needId)) {
      throw new Error("UNKNOWN_CONTEXTUAL_NEED");
    }
  }

  const proposals = input.registry.proposals;

  const unique = new Set<string>();

  for (const proposal of proposals) {
    const definition = documentaryConfigurationDefinitions.find(
      (item) => item.configurationId === proposal.configuration.id,
    );

    if (
      !definition ||
      proposal.identityId !== `kinetic:${definition.externalId}` ||
      proposal.configuration.version !==
      (definition.configurationVersion ?? "c3.9.3-draft-1") ||
      proposal.operationallyAuthorized !== false ||
      proposal.priority !== null
    ) {
      throw new Error("INVALID_CONFIGURATION_REFERENCE");
    }

    if (unique.has(proposal.configuration.id)) {
      throw new Error("DUPLICATE_CONFIGURATION_REFERENCE");
    }

    unique.add(proposal.configuration.id);
  }

  const needs = all.map((needId) => {
    const kind = mandatory.includes(needId)
      ? "required"
      : complementary.includes(needId)
        ? "complementary"
        : "contextual";

    const required =
      kind === "required" || (kind === "contextual" && requested.has(needId));

    const candidates = proposals.flatMap((proposal) => {
      const links = objectiveReviewLinks.filter(
        (link) =>
          link.configurationId === proposal.configuration.id &&
          link.needId === needId,
      );

      return links.flatMap((link) => {
        const roles = link.roles[objective];

        if (!roles?.length) return [];

        return [
          {
            identityId: proposal.identityId,
            configuration: { ...proposal.configuration },
            proposedRoles: [...roles],
            priority: null,
            eligibility: "PENDING_REVIEW" as const,
          },
        ];
      });
    });

    candidates.sort((a, b) =>
      a.identityId < b.identityId ? -1 : a.identityId > b.identityId ? 1 : 0,
    );

    return {
      needId,
      kind,
      required,
      candidates,
    };
  });

  return {
    status: "DOCUMENTARY_REVIEW" as const,
    version: "c3.9.5-draft-1",
    sourceRef: "C3.7.2",
    objective,
    level: input.level,
    needs,
    requiredRoles:
      objective === "cuerpo_griego"
        ? ["strength", "volume", "functional"]
        : objective === "strength"
          ? ["strength"]
          : ["volume"],
    missingRequiredProposals: needs
      .filter((need) => need.required && need.candidates.length === 0)
      .map(({ needId }) => needId),
    operationallyAuthorized: false as const,
  };
}
