export const regionalAuditIds = [
  "chest",
  "lats",
  "upper-back",
  "anterior-deltoid",
  "lateral-deltoid",
  "posterior-deltoid",
  "biceps",
  "triceps",
  "quadriceps",
  "hamstrings",
  "glutes",
  "calves",
  "trunk"
] as const;

export type RegionalId =
  typeof regionalAuditIds[number] | "hip-abductors";

type RegionalIntent = "resistance" | "functional";

type RegionalDefinition = Readonly<{
  configurationId: string;
  configurationVersion: string;
  region: RegionalId;
  intent: RegionalIntent;
  sourceRefs: readonly string[];
}>;

const catalogue = "catalog-v2-profiles-draft.json";

const shoulderEvidence =
  "https://pubmed.ncbi.nlm.nih.gov/39593452/";

const posteriorEvidence =
  "https://pubmed.ncbi.nlm.nih.gov/24947920/";

const backEvidence =
  "https://www.acefitness.org/continuing-education/certified/special-dec-2018-issue/7146/ace-sponsored-research-what-is-the-best-back-exercise/";

function target(
  configurationId: string,
  region: RegionalId,
  intent: RegionalIntent = "resistance",
  references: readonly string[] = [],
  configurationVersion = "c3.9.3-draft-1"
): RegionalDefinition {
  return {
    configurationId,
    configurationVersion,
    region,
    intent,
    sourceRefs: [catalogue, ...references]
  };
}

export const regionalReviewDefinitions: readonly RegionalDefinition[] = [
  target("bench-press-barbell-flat", "chest"),
  target("push-up-floor", "chest"),
  target("seated-row-low-cable", "upper-back", "resistance", [backEvidence]),
  target("lat-pulldown-wide-grip", "lats", "resistance", [backEvidence]),
  target("seated-dumbbell-press", "anterior-deltoid", "resistance", [shoulderEvidence]),
  target("bodyweight-squat", "quadriceps"),
  target("goblet-squat-kettlebell", "quadriceps"),
  target("leg-press-machine", "quadriceps"),
  target("hip-thrust-barbell-bench", "glutes"),
  target("seated-leg-curl", "hamstrings"),
  target("leg-extension", "quadriceps"),
  target("standing-calf-raise", "calves"),
  target("machine-hip-abduction", "hip-abductors"),
  target("dumbbell-lateral-raise", "lateral-deltoid", "resistance", [shoulderEvidence]),
  target("reverse-fly-machine", "posterior-deltoid", "resistance", [posteriorEvidence]),
  target("low-cable-biceps-curl", "biceps"),
  target("cable-triceps-pushdown", "triceps"),
  target("forearm-plank-floor", "trunk", "functional"),
  target("cable-pallof-press", "trunk", "functional"),
  target("barbell-romanian-deadlift-bilateral", "hamstrings", "resistance", [], "c3.10.1-draft-1"),
  target("dumbbell-romanian-deadlift-bilateral", "hamstrings", "resistance", [], "c3.10.1-draft-1")
];
