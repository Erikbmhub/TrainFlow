import type { CompletionCriterion } from "./sport-prescription.types.ts";

const groups = {
  chest: ["chest"], lats: ["lats"], upperBack: ["upper-back"],
  shoulders: ["anterior-deltoid", "lateral-deltoid", "posterior-deltoid"],
  elbowFlexors: ["biceps"], elbowExtensors: ["triceps"], quadriceps: ["quadriceps"],
  hamstrings: ["hamstrings"], glutes: ["glutes"], calves: ["calves"],
} as const;

export const weeklyGroupFrequencyVersion = "c2-synthetic-groups-v1";

export function weeklyGroupFrequencyCriteria(): Extract<CompletionCriterion, { kind: "group_frequency" }>[] {
  return Object.entries(groups).map(([groupId, regions]) => ({
    id: `group:${groupId}`, groupId, regions: [...regions], kind: "group_frequency", minDays: 2, importance: "required",
  }));
}
