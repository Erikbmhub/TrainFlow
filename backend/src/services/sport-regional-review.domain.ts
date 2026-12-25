import {
  regionalAuditIds,
  regionalReviewDefinitions,
  type RegionalId
} from "../data/catalog-v2/regional-review-definitions.ts";

import {
  documentaryConfigurationDefinitions
} from "../data/catalog-v2/configuration-definitions.ts";

import type {
  buildObjectivePolicyReview
} from "./sport-objective-policy-review.domain.ts";

type Review = ReturnType<typeof buildObjectivePolicyReview>;

type RegionalCandidate = Readonly<{
  identityId: string;
  configurationId: string;
  configurationVersion: string;
  intent: "resistance" | "functional";
  sourceRefs: readonly string[];
}>;

export function auditRegionalCandidates(review: Review) {
  if (
    review.status !== "DOCUMENTARY_REVIEW" ||
    review.operationallyAuthorized !== false
  ) {
    throw new Error("INVALID_REGIONAL_REVIEW");
  }

  const byRegion = new Map<
    RegionalId, Map<string, RegionalCandidate>
  >();

  for (const need of review.needs) {
    if (need.kind === "contextual" && !need.required) {
      continue;
    }

    for (const candidate of need.candidates) {
      if (
        candidate.priority !== null ||
        candidate.eligibility !== "PENDING_REVIEW"
      ) {
        throw new Error("INVALID_REGIONAL_CANDIDATE");
      }

      const definition =
        documentaryConfigurationDefinitions.find(
          (entry) =>
            entry.configurationId === candidate.configuration.id
        );

      if (
        !definition ||
        candidate.identityId !==
          `kinetic:${definition.externalId}` ||
        candidate.configuration.version !==
          (definition.configurationVersion ?? "c3.9.3-draft-1")
      ) {
        throw new Error("REGIONAL_CONFIGURATION_MISMATCH");
      }

      const mappings = regionalReviewDefinitions.filter(
        (entry) =>
          entry.configurationId === candidate.configuration.id &&
          entry.configurationVersion === candidate.configuration.version
      );

      for (const mapping of mappings) {
        const compatible = mapping.intent === "functional"
          ? candidate.proposedRoles.includes("functional")
          : candidate.proposedRoles.some(
              (role) => role === "strength" || role === "volume"
            );

        if (!compatible) continue;

        const key = JSON.stringify([
          candidate.identityId,
          candidate.configuration.id,
          candidate.configuration.version
        ]);

        const entries =
          byRegion.get(mapping.region) ??
          new Map<string, RegionalCandidate>();

        entries.set(key, {
          identityId: candidate.identityId,
          configurationId: candidate.configuration.id,
          configurationVersion: candidate.configuration.version,
          intent: mapping.intent,
          sourceRefs: [...mapping.sourceRefs]
        });

        byRegion.set(mapping.region, entries);
      }
    }
  }

  const allRegions = [
    ...regionalAuditIds,
    "hip-abductors"
  ] as const;

  const regions = allRegions.map((region) => {
    const candidates = [
      ...(byRegion.get(region)?.values() ?? [])
    ].sort((a, b) =>
      a.configurationId < b.configurationId ? -1
        : a.configurationId > b.configurationId ? 1 : 0
    );

    return {
      region,
      auditRegion: region !== "hip-abductors",
      candidates,
      status: candidates.length
        ? "CANDIDATE_PRESENT" as const
        : "NO_CANDIDATE" as const
    };
  });

  return {
    status: "DOCUMENTARY_REGIONAL_REVIEW" as const,
    objective: review.objective,
    level: review.level,
    regions,
    missingRegions: regions
      .filter(
        (entry) =>
          entry.auditRegion && entry.candidates.length === 0
      )
      .map(({ region }) => region),
    sportingCoverageAccredited: false as const,
    frequencyAccredited: false as const,
    operationallyAuthorized: false as const
  };
}
