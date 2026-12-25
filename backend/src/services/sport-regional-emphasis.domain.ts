import {
  regionalEmphasisPresets,
  selectableEmphasisRegions,
} from "../data/catalog-v2/regional-emphasis-definitions.ts";

import type {
  ProfileKind,
} from "../data/catalog-v2/regional-emphasis-definitions.ts";

import type {
  PrescriptionPolicy,
} from "./sport-prescription.types.ts";

type EmphasisInput = Readonly<{
  kind: ProfileKind;
  emphasis?: readonly string[];
}>;

type InvalidReason =
  | "UNKNOWN_PROFILE"
  | "INVALID_EMPHASIS"
  | "UNKNOWN_REGION"
  | "DUPLICATE_REGION";

type EmphasisResult =
  | Readonly<{
      status: "RESOLVED";
      source: "preset" | "explicit";
      profile: PrescriptionPolicy["profile"];
    }>
  | Readonly<{
      status: "INVALID_PROFILE";
      reason: InvalidReason;
      region?: string;
    }>;

const allowedRegions = new Set<string>(
  selectableEmphasisRegions
);

export function resolveRegionalEmphasis(
  input: EmphasisInput
): EmphasisResult {
  if (
    !input ||
    !Object.hasOwn(regionalEmphasisPresets, input.kind)
  ) {
    return {
      status: "INVALID_PROFILE",
      reason: "UNKNOWN_PROFILE",
    };
  }

  const source =
    input.emphasis === undefined ? "preset" : "explicit";

  const regions =
    input.emphasis === undefined
      ? regionalEmphasisPresets[input.kind]
      : input.emphasis;

  if (!Array.isArray(regions)) {
    return {
      status: "INVALID_PROFILE",
      reason: "INVALID_EMPHASIS",
    };
  }

  const seen = new Set<string>();
  const emphasis: string[] = [];

  for (const region of regions) {
    if (
      typeof region !== "string" ||
      !allowedRegions.has(region)
    ) {
      return {
        status: "INVALID_PROFILE",
        reason: "UNKNOWN_REGION",
        ...(typeof region === "string" ? { region } : {}),
      };
    }

    if (seen.has(region)) {
      return {
        status: "INVALID_PROFILE",
        reason: "DUPLICATE_REGION",
        region,
      };
    }

    seen.add(region);
    emphasis.push(region);
  }

  return {
    status: "RESOLVED",
    source,
    profile: {
      kind: input.kind,
      emphasis,
    },
  };
}
