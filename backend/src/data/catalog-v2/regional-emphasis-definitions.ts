import { regionalAuditIds } from "./regional-review-definitions.ts";
import type { PrescriptionPolicy } from "../../services/sport-prescription.types.ts";

export type ProfileKind = PrescriptionPolicy["profile"]["kind"];

export const selectableEmphasisRegions = [
  ...regionalAuditIds,
  "hip-abductors",
] as const;

export type EmphasisRegion =
  typeof selectableEmphasisRegions[number];

export const regionalEmphasisPresets = {
  male: [
    "lateral-deltoid",
    "posterior-deltoid",
    "lats",
    "upper-back",
    "chest",
    "anterior-deltoid",
  ],
  female: [
    "glutes",
    "quadriceps",
    "hamstrings",
    "hip-abductors",
    "calves",
  ],
  custom: [],
} as const satisfies Record<
  ProfileKind,
  readonly EmphasisRegion[]
>;
