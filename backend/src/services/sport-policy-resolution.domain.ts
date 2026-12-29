import { regionalAuditIds } from "../data/catalog-v2/regional-review-definitions.ts";
import type { ReviewObjective } from "../data/catalog-v2/objective-review-links.ts";
import { resolveDocumentaryNeedRow } from "./sport-objective-policy-review.domain.ts";
import type { CompletionCriterion, Level, Need, PrescriptionPolicy } from "./sport-prescription.types.ts";
import { quantitativeHypotheses, resolveQuantitativeBands, type QuantitativePhase } from "./sport-quantitative-bands.ts";
import { resolveRegionalEmphasis } from "./sport-regional-emphasis.domain.ts";

type ProductProfile = PrescriptionPolicy["profile"]["kind"] | "neutral";
const weeklySessionCounts = [3, 4, 5, 6] as const;
type Request = Readonly<{
  objective: ReviewObjective;
  level: Level;
  phase: QuantitativePhase;
  sessions: typeof weeklySessionCounts[number];
  minutes: 60 | 90;
  profile: Readonly<{ kind: ProductProfile; emphasis?: readonly string[] }>;
  requestedContextualNeeds?: readonly string[];
  weeklyVolumePolicy?: "g1.2";
}>;

const boundary = { operationallyAuthorized: false, persistableAsPlan: false } as const;
const policyVersion = "c3.12.2-synthetic-1";
const anchors = new Set(["EMPUJE", "TRACCION", "RODILLA", "POSTERIOR", "BISAGRA"]);
const strengthAnchors = new Set(["EMPUJE", "TRACCION", "BISAGRA"]);
const reservedNeeds = new Set(["AEROBICO", "CARRERA_EXTERIOR"]);
const intensity = { strength: "force", volume: "volume", functional: "quality" } as const;
type SupportedRole = keyof typeof intensity;

function stimuliFor(objective: ReviewObjective, needId: string): readonly SupportedRole[] {
  if (reservedNeeds.has(needId)) return [];
  if (needId === "TRONCO" || needId === "UNILATERAL") return ["functional"];
  if (!anchors.has(needId)) return [objective === "strength" && !needId.endsWith("_COMPLEMENTO") ? "strength" : "volume"];
  if (objective === "strength") return ["strength"];
  if (objective === "hypertrophy") return ["volume"];
  // Synthetic policy for mixed stimuli, not a calendar or a choice of exercise.
  return strengthAnchors.has(needId) ? ["strength", "volume"] : ["volume", "strength"];
}

export function resolveSportPolicy(request: Request, matrix: unknown) {
  const reject = (reason: string, detail?: string) =>
    ({ ...boundary, status: "POLICY_NOT_RESOLVED" as const, reason, detail });
  const { objective, level, phase, sessions, minutes, profile } = request;
  if (!["strength", "hypertrophy", "cuerpo_griego"].includes(objective)) return reject("UNSUPPORTED_OBJECTIVE");
  if (!["beginner", "intermediate", "expert"].includes(level)) return reject("UNKNOWN_LEVEL");
  if (phase !== "entry" && phase !== "habitual") return reject("UNKNOWN_PHASE");
  if (!weeklySessionCounts.includes(sessions) || (minutes !== 60 && minutes !== 90)) return reject("INVALID_WEEK_BUDGET");
  if (profile.kind === "neutral" && profile.emphasis?.length) return reject("NEUTRAL_WITH_EMPHASIS");
  if (profile.kind === "custom" && profile.emphasis === undefined) return reject("CUSTOM_EMPHASIS_REQUIRED");
  const emphasis = resolveRegionalEmphasis(profile.kind === "neutral"
    ? { kind: "custom", emphasis: [] }
    : { kind: profile.kind, emphasis: profile.emphasis });
  if (emphasis.status !== "RESOLVED") return reject(emphasis.reason, emphasis.region);

  let documentaryNeeds;
  try {
    documentaryNeeds = resolveDocumentaryNeedRow(objective, level, matrix, request.requestedContextualNeeds);
  } catch (error) {
    return reject("DOCUMENTARY_POLICY_UNRESOLVED", error instanceof Error ? error.message : undefined);
  }
  const unsupported = documentaryNeeds.needs.find(({ needId, required }) => required && reservedNeeds.has(needId));
  if (unsupported) return reject("CONTEXTUAL_STIMULUS_NOT_SUPPORTED", unsupported.needId);

  const slots = documentaryNeeds.needs.flatMap(({ needId, kind, required }) =>
    stimuliFor(objective, needId).map((role, index) => {
      const id = `${needId}:${role}`;
      return {
        id, needId, kind, role, required: required && index === 0,
        active: kind !== "contextual" || required,
        stimulusId: `${objective}:${phase}:${id}`,
        methods: structuredClone(resolveQuantitativeBands(objective, level, phase, role)),
      };
    }));

  const maxSeconds = minutes * 60;
  const weeklyVolumePolicy = request.weeklyVolumePolicy === "g1.2"
    && objective === "cuerpo_griego" && level === "intermediate" && phase === "habitual" ? "g1.2" as const : undefined;
  if (request.weeklyVolumePolicy && !weeklyVolumePolicy) return reject("UNSUPPORTED_WEEKLY_VOLUME_POLICY");
  const frequencyRegions = { ...Object.fromEntries(regionalAuditIds.map((region) => [region, "applicable" as const])),
    "hip-abductors": "pending" as const };
  const coverage = regionalAuditIds.map((region) => ({
    region, channel: region === "trunk" ? "functional" as const : "muscular" as const, targetDays: 2,
  }));
  const criteria: CompletionCriterion[] = [
    { id: "session-count", kind: "sessions", importance: "required", count: sessions },
    { id: "session-time", kind: "session_time", importance: "required", maxSeconds },
    ...slots.filter(({ active }) => active).map(({ id, required }): CompletionCriterion => ({
      id: `need:${id}`, kind: "need", needId: id, importance: required ? "required" : "preferred",
    })),
    ...coverage.map(({ region, channel, targetDays }): CompletionCriterion => ({
      id: `frequency:${region}`, kind: "frequency", importance: "preferred", region, channel, minDays: targetDays,
    })),
  ];
  const needs = Object.fromEntries(slots.filter(({ active }) => active).map(({ id, role, stimulusId }): [string, Need] =>
    [id, { role, stimulusId, intensity: intensity[role] }]));
  const prescription: Extract<PrescriptionPolicy, { schemaVersion: 2 }> = {
    schemaVersion: 2,
    key: { id: `synthetic:${objective}:${level}:${phase}`, version: weeklyVolumePolicy ? `${policyVersion}+g1.2` : policyVersion },
    objective,
    levels: { resistance: level },
    profile: emphasis.profile,
    needs,
    frequency: { regions: frequencyRegions, recovery: { status: "unassessed", constraintRefs: [] } },
    completion: { version: policyVersion, scope: "SYNTHETIC_ONLY", criteria },
    provenance: { sourceRef: weeklyVolumePolicy ? "C3.7.2+C3.8.3+C3.12.2+G.1.2" : "C3.7.2+C3.8.3+C3.12.2",
      approval: { status: "draft" } },
  };
  return {
    ...boundary,
    status: "POLICY_RESOLVED" as const,
    phase,
    weeklyVolumePolicy,
    documentaryNeeds,
    slots,
    prescription,
    regionalTargets: coverage,
    personalization: {
      productProfile: profile.kind, emphasis: emphasis.profile.emphasis,
      strategy: "REDISTRIBUTE_FIRST" as const, automaticallyIncreaseSets: false as const,
    },
    quantitativeVersion: quantitativeHypotheses.version,
  };
}

export type ResolvedSportPolicy = Extract<ReturnType<typeof resolveSportPolicy>, { status: "POLICY_RESOLVED" }>;
