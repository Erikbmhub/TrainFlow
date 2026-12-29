import { documentaryConfigurationDefinitions } from "./catalog-v2/configuration-definitions.ts";
import { regionalReviewDefinitions } from "./catalog-v2/regional-review-definitions.ts";
import { buildDocumentaryConfigurationRegistry } from "../services/catalog-v2-configurations.domain.ts";
import { selectionCandidateKey } from "../services/exercise-selection.domain.ts";
import type { CandidatePreparationContext, SyntheticCandidateEvidence } from "../services/sport-candidate-preparation.domain.ts";
import { resolveSportPolicy } from "../services/sport-policy-resolution.domain.ts";
import { prescriptionAlternativeId } from "../services/sport-prescription-alternatives.domain.ts";
import type { InventorySpace } from "../services/sport-weekly-inventory.domain.ts";
import { composeSyntheticWeeklyPrescription } from "../services/sport-weekly-prescription.domain.ts";

const sourceRef = "fixture:g1:D2-F2-F5.1:v1";
const request = {
  objective: "cuerpo_griego", level: "intermediate", phase: "habitual",
  profile: { kind: "neutral" }, sessions: 4, minutes: 60,
} as const;
// Capabilities and offered roles, not a selected inventory. The roster is limited to the D.2 identities.
const stations = [
  ["bench-press-barbell-flat", "upper", "EMPUJE", 45, "external_total", ["strength"], ["volume"]],
  ["seated-row-low-cable", "upper", "TRACCION", 30, "machine_reading", ["strength"], ["volume"]],
  ["lat-pulldown-wide-grip", "upper", "TRACCION", 30, "machine_reading", ["strength", "volume"], ["strength", "volume"]],
  ["seated-dumbbell-press", "upper", "EMPUJE", 10, "per_implement", ["strength"], ["volume"]],
  ["low-cable-biceps-curl", "upper", "BRAZOS_COMPLEMENTO", 12, "machine_reading", ["volume"], ["volume"]],
  ["cable-triceps-pushdown", "upper", "BRAZOS_COMPLEMENTO", 15, "machine_reading", ["volume"], ["volume"]],
  ["leg-press-machine", "lower", "RODILLA", 65, "machine_reading", ["volume"], ["strength"]],
  ["hip-thrust-barbell-bench", "lower", "POSTERIOR", 40, "external_total", ["strength"], ["volume"]],
  ["seated-leg-curl", "lower", "PIERNA_COMPLEMENTO", 25, "machine_reading", ["volume"], ["volume"]],
  ["standing-calf-raise", "lower", "PIERNA_COMPLEMENTO", 25, "machine_reading", ["volume"], ["volume"]],
  ["cable-pallof-press", "upper", "TRONCO", null, null, ["functional"], ["functional"]],
] as const;

const limits = { totalAttempts: 5000, assignmentAttemptsPerInventory: 1200 } as const;
const allowedByArea = { upper: ["d1", "d4"], lower: ["d2", "d6"] } as const;
type Input = Parameters<typeof composeSyntheticWeeklyPrescription>[0];
type Opportunity = InventorySpace["opportunities"][number];

export function weeklyExperimentG1(matrix: unknown, minutes: 60 | 90 = request.minutes): Input {
  const policy = resolveSportPolicy({ ...request, minutes }, matrix);
  if (policy.status !== "POLICY_RESOLVED") throw new Error(`G1_POLICY_NOT_RESOLVED:${policy.reason}`);
  const registry = buildDocumentaryConfigurationRegistry(documentaryConfigurationDefinitions
    .filter(({ configurationId }) => stations.some(([id]) => id === configurationId))
    .map(({ externalId, role }) => ({
      key: `kinetic:${externalId}`, status: role === "CORE" ? "CORE_CONDITIONED" : "COMPLEMENTARY_REVIEW",
      sportsValidated: false, v2Eligible: false,
    })));
  const snapshot = {
    snapshotRef: sourceRef,
    scope: { contextRef: "fixture:g1:fictional-stations", objectiveId: request.objective, levelId: request.level },
    policy: policy.prescription.key, equipmentRevision: sourceRef, evidenceRevision: sourceRef,
    exclusionsRevision: sourceRef, catalogRevision: "documentary:D2:C3.4-7", configurationsRevision: sourceRef,
  };
  const evidence: SyntheticCandidateEvidence[] = [];
  const opportunities: Opportunity[] = [];
  const allowedWindows: NonNullable<Input["allowedWindows"]>[number][] = [];
  const rules: NonNullable<Input["recovery"]>["rules"][number][] = [];
  for (const [configuration, area, pattern, kg, basis, firstRoles, secondRoles] of stations) {
    const proposal = registry.proposals.find(({ configuration: item }) => item.id === configuration);
    const projection = regionalReviewDefinitions.find((item) => item.configurationId === configuration
      && item.configurationVersion === proposal?.configuration.version);
    if (!projection || !proposal) throw new Error(`G1_DOCUMENTARY_REFERENCE_MISSING:${configuration}`);
    const candidate = { identity: { id: proposal.identityId, version: "fixture:g1:identity-v1" }, configuration: proposal.configuration };
    const key = selectionCandidateKey(candidate);
    const family = { id: `synthetic:${configuration}`, evidenceRef: `${sourceRef}:family:${configuration}` };
    const dosesByNeed = new Map<string, SyntheticCandidateEvidence["doses"][number][]>();
    for (const [index, roles] of [firstRoles, secondRoles].entries()) {
      const id = `${configuration}:${index + 1}`;
      const options: Opportunity["options"][number][] = [];
      for (const role of roles) {
        const needId = `${pattern}:${role}`;
        const shared = configuration === "hip-thrust-barbell-bench" && role === "strength";
        const seriesOptions = configuration === "bench-press-barbell-flat" && role === "strength" ? [2, 3] : [2];
        for (const sets of seriesOptions) {
          const combinationRef = `${sourceRef}:${id}:${role}:${sets}`;
          const functional = role === "functional";
          const force = role === "strength";
          const reps = shared ? 8 : force ? 6 : 10;
          if (!functional && (kg === null || basis === null)) throw new Error(`G1_LOAD_MISSING:${id}`);
          const dose: SyntheticCandidateEvidence["doses"][number] = {
            combinationRef, hypothesisVersion: policy.quantitativeVersion,
            method: force ? "force" : role, sets, workSeconds: 30,
            pauseSeconds: functional ? 75 : shared ? 150 : force ? 180 : 120, transitionSeconds: 45,
            dose: kg === null || basis === null ? { method: "technical", discipline: "resistance" } : {
              method: "resistance", repetitions: { min: reps, max: reps },
              load: { unit: "kg", value: kg, basis }, targetRpe: { scale: "rir_rpe", value: 7 },
            },
          };
          const add = (need: string, offered: typeof dose) => {
            const doses = dosesByNeed.get(need) ?? [];
            doses.push(offered);
            dosesByNeed.set(need, doses);
            return prescriptionAlternativeId(key, need, combinationRef);
          };
          options.push({
            primaryId: add(needId, dose),
            ...(shared && {
              sharedIds: [add("POSTERIOR:volume", { ...dose, method: "volume" })],
              sharedEvidenceRef: `${sourceRef}:shared-posterior`,
            }),
            contributions: [{ region: projection.region, kind: functional ? "functional" : "direct",
              evidenceRef: `${sourceRef}:D2-projection:${configuration}` }],
            ...(!functional && { targetEffortRef: `${sourceRef}:simulated-effort:${combinationRef}` }),
          });
        }
      }
      opportunities.push({ id, options });
      allowedWindows.push({ occurrenceId: id, windowIds: allowedByArea[area] });
    }
    for (const [needId, doses] of dosesByNeed) {
      const scope = { ...snapshot.scope, policy: snapshot.policy, needId, stimulusId: policy.prescription.needs[needId].stimulusId };
      const eligibilityScope = { ...scope, ...candidate };
      evidence.push({
        candidate, scope, family, doses,
        approval: { scope: eligibilityScope, status: "approved" },
        evidence: proposal.requiredVerification.map((source) => ({
          source, requirementId: source, scope: eligibilityScope, outcome: "confirmed",
          ref: `${sourceRef}:${configuration}:${needId}:${source}`,
        })),
        priority: { role: "GENERAL", adequacy: "SUITABLE", evidenceRef: `${sourceRef}:simulated-adequacy:${needId}` },
      });
    }
    rules.push({
      id: configuration, evidenceRef: `${sourceRef}:simulated-separation`, minGapSeconds: 48 * 3600,
      first: { kind: "occurrence", id: `${configuration}:1` }, second: { kind: "occurrence", id: `${configuration}:2` },
    });
  }
  const context: CandidatePreparationContext = {
    validity: { snapshot, evaluatedAt: 10, validUntil: 100 }, current: structuredClone(snapshot), at: 20,
    facts: { scope: "SYNTHETIC_ONLY", snapshotRef: snapshot.snapshotRef,
      identityVersions: Object.fromEntries(evidence.map(({ candidate }) => [candidate.identity.id, candidate.identity.version])),
      equipment: [...new Set(registry.proposals.flatMap(({ equipment }) => equipment))], excludedIdentityIds: [], evidence },
  };
  return {
    policy, registry, context, limits, allowedWindows,
    space: { scope: "SYNTHETIC_ONLY", sourceRef, snapshotRef: snapshot.snapshotRef, completeness: "CLOSED", opportunities, maxAttempts: 2000 },
    availability: { status: "CONFIRMED", windows: [1, 2, 4, 6].map((day) => ({
      id: `d${day}`, day, startsAtSeconds: (day - 1) * 86400 + 18 * 3600,
      maxSeconds: minutes * 60, preparationSeconds: 600, reserveSeconds: 300,
    })) },
    recovery: { version: sourceRef, sourceRef, previous: { status: "ABSENT" }, next: { status: "ABSENT" }, rules },
    complementarities: [1, 2].map((number) => ({
      id: `lower-complement:${number}`, first: `leg-press-machine:${number}`,
      second: `hip-thrust-barbell-bench:${number}`, placement: "same_session",
      evidenceRef: `${sourceRef}:synthetic-lower-role-pair`,
    })),
  };
}

export function generateWeeklyExperimentG1(matrix: unknown, minutes: 60 | 90 = request.minutes) {
  return composeSyntheticWeeklyPrescription(weeklyExperimentG1(matrix, minutes));
}
