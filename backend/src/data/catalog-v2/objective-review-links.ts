import type {
  Objective,
  Stimulus,
} from "../../services/sport-prescription.types.ts";

export type ReviewObjective = Extract<
  Objective,
  "strength" | "hypertrophy" | "cuerpo_griego"
>;

type ReviewRoles = Readonly<
  Partial<Record<ReviewObjective, readonly Stimulus[]>>
>;

type ReviewLink = Readonly<{
  configurationId: string;
  needId: string;
  roles: ReviewRoles;
}>;

const anchors = {
  strength: ["strength"],
  hypertrophy: ["volume"],
  cuerpo_griego: ["strength", "volume"],
} as const;

const complements = {
  strength: ["volume"],
  hypertrophy: ["volume"],
  cuerpo_griego: ["volume"],
} as const;

const functional = {
  strength: ["functional"],
  hypertrophy: ["functional"],
  cuerpo_griego: ["functional"],
} as const;

export const objectiveReviewLinks: readonly ReviewLink[] = [
  {
    configurationId: "bench-press-barbell-flat",
    needId: "EMPUJE",
    roles: anchors,
  },
  {
    configurationId: "push-up-floor",
    needId: "EMPUJE",
    roles: anchors,
  },
  {
    configurationId: "seated-dumbbell-press",
    needId: "EMPUJE",
    roles: anchors,
  },
  {
    configurationId: "seated-row-low-cable",
    needId: "TRACCION",
    roles: anchors,
  },
  {
    configurationId: "lat-pulldown-wide-grip",
    needId: "TRACCION",
    roles: anchors,
  },
  {
    configurationId: "bodyweight-squat",
    needId: "RODILLA",
    roles: {
      strength: ["strength"],
      cuerpo_griego: ["strength"],
    },
  },
  {
    configurationId: "goblet-squat-kettlebell",
    needId: "RODILLA",
    roles: anchors,
  },
  {
    configurationId: "leg-press-machine",
    needId: "RODILLA",
    roles: anchors,
  },
  {
    configurationId: "hip-thrust-barbell-bench",
    needId: "POSTERIOR",
    roles: anchors,
  },
  {
    configurationId: "seated-leg-curl",
    needId: "PIERNA_COMPLEMENTO",
    roles: complements,
  },
  {
    configurationId: "leg-extension",
    needId: "PIERNA_COMPLEMENTO",
    roles: complements,
  },
  {
    configurationId: "standing-calf-raise",
    needId: "PIERNA_COMPLEMENTO",
    roles: complements,
  },
  {
    configurationId: "machine-hip-abduction",
    needId: "PIERNA_COMPLEMENTO",
    roles: complements,
  },
  {
    configurationId: "dumbbell-lateral-raise",
    needId: "HOMBRO_COMPLEMENTO",
    roles: complements,
  },
  {
    configurationId: "reverse-fly-machine",
    needId: "HOMBRO_COMPLEMENTO",
    roles: complements,
  },
  {
    configurationId: "low-cable-biceps-curl",
    needId: "BRAZOS_COMPLEMENTO",
    roles: complements,
  },
  {
    configurationId: "cable-triceps-pushdown",
    needId: "BRAZOS_COMPLEMENTO",
    roles: complements,
  },
  {
    configurationId: "forearm-plank-floor",
    needId: "TRONCO",
    roles: functional,
  },
  {
    configurationId: "cable-pallof-press",
    needId: "TRONCO",
    roles: functional,
  },

  {
    configurationId: "barbell-romanian-deadlift-bilateral",
    needId: "BISAGRA",
    roles: anchors
  },
  {
    configurationId: "dumbbell-romanian-deadlift-bilateral",
    needId: "BISAGRA",
    roles: anchors
  },

];
