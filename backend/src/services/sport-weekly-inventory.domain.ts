import { selectionCandidateKey } from "./exercise-selection.domain.ts";
import type { CandidatePreparationContext } from "./sport-candidate-preparation.domain.ts";
import { searchComposition } from "./sport-composition-search.domain.ts";
import { experimentalDoseKey, whole } from "./sport-experimental-dose.domain.ts";
import type { DocumentaryConfigurationRegistry } from "./sport-objective-policy-review.domain.ts";
import type { ResolvedSportPolicy } from "./sport-policy-resolution.domain.ts";
import { preparePrescriptionAlternatives } from "./sport-prescription-alternatives.domain.ts";
import { isAccreditedIndirectExposure } from "./sport-prescription-validation.domain.ts";
import type { InventoryOccurrence } from "./sport-prescription.types.ts";
import { evaluateBudgetVolume, resolveWeeklySportBudget } from "./sport-weekly-budget.domain.ts";
import { byKey } from "./sport-weekly-score.domain.ts";

type Alternative = ReturnType<typeof preparePrescriptionAlternatives>["alternatives"][number];
type Option = Readonly<{
  primaryId: string;
  sharedIds?: readonly string[];
  sharedEvidenceRef?: string;
  targetEffortRef?: string;
  comparableLoadRef?: string;
  contributions?: InventoryOccurrence["contributions"];
}>;
export type InventorySpace = Readonly<{
  scope: "SYNTHETIC_ONLY";
  snapshotRef: string;
  sourceRef: string;
  completeness: "CLOSED" | "PARTIAL";
  opportunities: readonly Readonly<{ id: string; options: readonly Option[] }>[];
  conflicts?: readonly (readonly [string, string])[];
  maxAttempts: number;
}>;
type Choice = Readonly<{
  occurrence: InventoryOccurrence;
  primary: Alternative;
  shared: readonly Alternative[];
  exposureRegions: ReadonlySet<string>;
  sharedEvidenceRef?: string;
  targetEffortRef?: string;
  comparableLoadRef?: string;
}>;
type Budget = ReturnType<typeof resolveWeeklySportBudget>;

const boundary = { scope: "SYNTHETIC_ONLY", operationallyAuthorized: false, persistableAsPlan: false } as const;
const version = "f3.2-synthetic-inventory-v1";

function resolveChoice(
  id: string, option: Option, offers: ReadonlyMap<string, Alternative>, policy: ResolvedSportPolicy["prescription"],
) {
  const primary = offers.get(option.primaryId);
  const sharedIds = [...option.sharedIds ?? []].sort(byKey);
  const shared = sharedIds.map((ref) => offers.get(ref));
  if (!primary || shared.some((item) => !item) || !option.contributions
    || (shared.length && !option.sharedEvidenceRef?.trim())) {
    return { gap: "OCCURRENCE_EVIDENCE_INSUFFICIENT" };
  }
  const otherNeeds = shared.filter((item) => item !== undefined);
  const relations = [primary, ...otherNeeds];
  if (new Set(relations.map(({ needId }) => needId)).size !== relations.length || otherNeeds.some((item) =>
    selectionCandidateKey(item.candidate) !== selectionCandidateKey(primary.candidate)
    || item.offer.combinationRef !== primary.offer.combinationRef
    || experimentalDoseKey(item.offer) !== experimentalDoseKey(primary.offer))) {
    return { conflict: "SHARED_DOSE_MISMATCH" };
  }
  const { offer } = primary;
  if ((offer.dose.method === "resistance" && offer.dose.targetRpe && !option.targetEffortRef?.trim())
    || (offer.relativePercent !== undefined && !option.comparableLoadRef?.trim())) {
    return { gap: "DOSE_CONTEXT_EVIDENCE_INSUFFICIENT" };
  }
  const contributions = [...option.contributions].sort((a, b) => byKey(a.region, b.region) || byKey(a.kind, b.kind));
  const keys = contributions.map(({ region, kind }) => JSON.stringify([region, kind]));
  if (new Set(keys).size !== keys.length || contributions.some(({ kind, region, evidenceRef }) =>
    !region.trim() || !evidenceRef.trim() || !["direct", "indirect", "functional"].includes(kind)
    || (primary.offer.dose.method === "technical" && kind === "direct"))) {
    return { conflict: "INVALID_OR_DUPLICATE_CONTRIBUTION" };
  }
  const exposureRegions = new Set(contributions.flatMap(({ region, kind, evidenceRef }) =>
    kind === "direct" || (kind === "indirect" &&
      isAccreditedIndirectExposure(primary.family.id, relations, region, evidenceRef, policy)) ? [region] : []));
  const choice: Choice = {
    occurrence: {
      id, candidate: primary.candidate, needId: primary.needId, combinationRef: primary.offer.combinationRef,
      additionalNeedIds: otherNeeds.map(({ needId }) => needId), contributions,
    },
    primary, shared: otherNeeds, exposureRegions, sharedEvidenceRef: option.sharedEvidenceRef,
    targetEffortRef: option.targetEffortRef, comparableLoadRef: option.comparableLoadRef,
  };
  return { choice };
}

function measure(choices: readonly Choice[], budget: Budget) {
  const primaryRoleSets = { strength: 0, volume: 0 };
  let technicalUnits = 0;
  const credits = new Map<string, { region: string; directSets: number; indirectSets: number; functionalSets: number }>();
  const needs = new Set<string>();
  const exposures = new Map(budget.minima.groupFrequency.map(({ id }) => [id, 0]));
  for (const { primary, shared, occurrence, exposureRegions } of choices) {
    const { sets } = primary.offer;
    if (primary.role === "functional") technicalUnits += sets;
    else primaryRoleSets[primary.role] += sets;
    for (const relation of [primary, ...shared]) needs.add(relation.needId);
    for (const { region, kind } of occurrence.contributions) {
      const credit = credits.get(region) ?? { region, directSets: 0, indirectSets: 0, functionalSets: 0 };
      if (kind === "direct") credit.directSets += sets;
      else if (kind === "indirect") credit.indirectSets += sets;
      else credit.functionalSets += sets;
      credits.set(region, credit);
    }
    for (const group of budget.minima.groupFrequency) {
      if (group.regions.some((region) => exposureRegions.has(region))) {
        exposures.set(group.id, (exposures.get(group.id) ?? 0) + 1);
      }
    }
  }
  const volume = evaluateBudgetVolume(budget, primaryRoleSets, technicalUnits,
    [...credits.values()].sort((a, b) => byKey(a.region, b.region)));
  return { volume, needs, exposures };
}

function compareScore(left: readonly number[], right: readonly number[]) {
  const index = left.findIndex((value, position) => value !== right[position]);
  return index < 0 ? 0 : left[index] - right[index];
}

const choiceKey = ({ primary, shared, occurrence, sharedEvidenceRef, targetEffortRef, comparableLoadRef }: Choice) =>
  JSON.stringify([primary.id, shared.map(({ id }) => id),
    occurrence.contributions.map(({ region, kind, evidenceRef }) => [region, kind, evidenceRef]),
    sharedEvidenceRef, targetEffortRef, comparableLoadRef]);

export function selectWeeklyPrescriptionInventory(
  policy: ResolvedSportPolicy, registry: DocumentaryConfigurationRegistry,
  context: CandidatePreparationContext, space: InventorySpace,
  retention: "PREFERENCE_FRONTIER" | "PLACEMENT_CANDIDATES" = "PREFERENCE_FRONTIER",
) {
  const diagnostics: { code: string; ref?: string; needId?: string; candidateKey?: string; detail?: string }[] = [];
  let attempts = 0;
  const outcome = <Status extends string>(status: Status) => ({ ...boundary, status, attempts, diagnostics });
  const opportunityIds = new Set(space.opportunities.map(({ id }) => id));
  if (space.scope !== "SYNTHETIC_ONLY" || space.snapshotRef !== context.facts.snapshotRef
    || !space.sourceRef.trim() || !whole(space.maxAttempts, 0) || !["CLOSED", "PARTIAL"].includes(space.completeness)
    || opportunityIds.size !== space.opportunities.length || space.opportunities.some(({ id }) => !id.trim())
    || space.conflicts?.some(([a, b]) => a === b || !opportunityIds.has(a) || !opportunityIds.has(b))) {
    diagnostics.push({ code: "INVALID_INVENTORY_SPACE" });
    return outcome("INVALID_INPUT");
  }
  const prepared = preparePrescriptionAlternatives(policy, registry, context);
  diagnostics.push(...prepared.diagnostics);
  if (prepared.status === "NOT_PREPARED") return outcome("INSUFFICIENT_EVIDENCE");

  const budget = resolveWeeklySportBudget(policy);
  const priorityGaps = budget.exploration?.priorityGaps;
  const offers = new Map(prepared.alternatives.map((item) => [item.id, item]));
  let evidenceGap = space.completeness === "PARTIAL" || prepared.pending.some(({ importance }) => importance === "required");
  const conflicts = new Map<string, Set<string>>();
  for (const [a, b] of space.conflicts ?? []) {
    for (const [from, to] of [[a, b], [b, a]]) {
      const incompatible = conflicts.get(from) ?? new Set<string>();
      incompatible.add(to);
      conflicts.set(from, incompatible);
    }
  }
  const opportunities = [...space.opportunities].sort((a, b) => byKey(a.id, b.id)).map(({ id, options }) => {
    const choices: Choice[] = [];
    for (const option of options) {
      const result = resolveChoice(id, option, offers, policy.prescription);
      if (result.choice) choices.push(result.choice);
      else {
        if (result.gap) evidenceGap = true;
        diagnostics.push({ code: result.gap ?? result.conflict ?? "INVALID_OPTION", ref: id });
      }
    }
    if (retention === "PLACEMENT_CANDIDATES") {
      return [...new Map(choices.map((choice) => [choiceKey(choice), choice])).entries()]
        // G.1.2 explores larger admitted options early under the cutoff; final ranking still
        // prefers fewer sets when they satisfy the same needs and direct-credit targets.
        .sort(([a, left], [b, right]) =>
          (priorityGaps ? right.primary.offer.sets - left.primary.offer.sets : 0) || byKey(a, b))
        .map(([, choice]) => choice);
    }
    return choices.sort((a, b) => byKey(choiceKey(a), choiceKey(b)));
  });
  diagnostics.sort((a, b) => byKey(
    JSON.stringify([a.ref, a.needId, a.candidateKey, a.code, a.detail]),
    JSON.stringify([b.ref, b.needId, b.candidateKey, b.code, b.detail]),
  ));
  // Invalid attestations are not a proof of sporting infeasibility.
  if (diagnostics.some(({ code }) => code === "SHARED_DOSE_MISMATCH" || code === "INVALID_OR_DUPLICATE_CONTRIBUTION")) {
    return outcome("INVALID_INPUT");
  }

  const chosen: Choice[] = [];
  const preferred = budget.patterns.filter(({ importance }) => importance === "preferred");
  type Witness = { choices: Choice[]; score: number[]; metrics: ReturnType<typeof measure> };
  const witnesses: Witness[] = [];
  let limit = false;
  const findings = new Set<string>();
  const groups = budget.minima.groupFrequency;
  // Upper bound: one exposure per remaining opportunity, even if several of its options credit the group.
  const remainingExposures: number[][] = [groups.map(() => 0)];
  for (const choices of [...opportunities].reverse()) {
    const previous = remainingExposures.at(-1)!;
    remainingExposures.push(groups.map(({ regions }, index) => previous[index] + Number(
      choices.some(({ exposureRegions }) => regions.some((region) => exposureRegions.has(region))),
    )));
  }
  remainingExposures.reverse();
  const search = searchComposition<Choice | null, never>({
    length: opportunities.length,
    *optionsAt(depth) {
      for (const choice of [...opportunities[depth], null]) {
        if (attempts === space.maxAttempts) { limit = true; return; }
        attempts++;
        if (choice && chosen.some((item) => conflicts.get(choice.occurrence.id)?.has(item.occurrence.id))) {
          findings.add("OCCURRENCE_CONFLICT");
          continue;
        }
        const partial = measure(choice ? [...chosen, choice] : chosen, budget);
        if (partial.volume.violations.length) {
          findings.add("VOLUME_CEILING_EXCEEDED");
          continue;
        }
        if (groups.some(({ id, minDays }, index) =>
          (partial.exposures.get(id) ?? 0) + remainingExposures[depth + 1][index] < minDays)) {
          findings.add("GROUP_EXPOSURE_POTENTIAL_UNMET");
          continue;
        }
        yield choice;
      }
    },
    apply(choice) {
      if (choice) chosen.push(choice);
      return () => { if (choice) chosen.pop(); };
    },
    accept() {
      const metrics = measure(chosen, budget);
      if (budget.minima.requiredPatternIds.some((id) => !metrics.needs.has(id))) {
        findings.add("REQUIRED_PATTERN_UNMET");
        return;
      }
      if (budget.minima.groupFrequency.some(({ id, minDays }) => (metrics.exposures.get(id) ?? 0) < minDays)) {
        findings.add("GROUP_EXPOSURE_POTENTIAL_UNMET");
        return;
      }
      const { volume } = metrics;
      const emphasis = budget.emphasis.map((region) =>
        volume.preferences.find((item) => item.region === region)?.shortfall ?? 0);
      const score = [
        ...emphasis, ...(priorityGaps ? [volume.preferences.reduce((total, { region, shortfall }) =>
          total + (priorityGaps.some((gap) => gap === region) ? shortfall : 0), 0)] : []),
        preferred.filter(({ id }) => !metrics.needs.has(id)).length,
        volume.preferences.reduce((total, { shortfall }) => total + shortfall, 0),
        volume.resistanceSets, volume.technicalUnits,
        -chosen.filter(({ primary }) => primary.trace.continuityEvidenceRef).length,
      ];
      const witness = { choices: [...chosen], score, metrics };
      // Sporting dominance is independent of availability and cannot prune placement candidates.
      if (retention === "PLACEMENT_CANDIDATES") {
        witnesses.push(witness);
        return;
      }
      // Retain distinct trade-offs between preference quality and physical/technical work.
      const qualityLength = emphasis.length + 2 + Number(Boolean(priorityGaps));
      const dominates = (a: Witness, b: Witness) => {
        const quality = compareScore(a.score.slice(0, qualityLength), b.score.slice(0, qualityLength));
        const physical = a.score[qualityLength] - b.score[qualityLength];
        const technical = a.score[qualityLength + 1] - b.score[qualityLength + 1];
        if (quality === 0 && physical === 0 && technical === 0) return compareScore(a.score, b.score) <= 0;
        return quality <= 0 && physical <= 0 && technical <= 0;
      };
      if (witnesses.some((other) => dominates(other, witness))) return;
      for (let index = witnesses.length - 1; index >= 0; index--) {
        if (dominates(witness, witnesses[index])) witnesses.splice(index, 1);
      }
      witnesses.push(witness);
    },
    limitReached: () => limit,
  });
  if (!witnesses.length) {
    diagnostics.push(...[...findings].sort(byKey).map((code) => ({ code })));
    if (search.status === "LIMIT") return outcome("SEARCH_INCONCLUSIVE");
    return evidenceGap ? outcome("INSUFFICIENT_EVIDENCE") : outcome("PROVEN_INFEASIBLE");
  }
  return {
    ...outcome("FEASIBLE_INVENTORY"), search: search.status, evidenceGap, schedule: "NOT_EVALUATED" as const,
    ...(retention === "PLACEMENT_CANDIDATES" && { rejectedBranches: [...findings].sort(byKey) }),
    inventories: witnesses.sort((a, b) => compareScore(a.score, b.score)).map(({ choices, metrics, score }) => ({
      ...boundary, version, snapshotRef: space.snapshotRef, sourceRef: space.sourceRef,
      occurrences: choices.map(({ occurrence }) => structuredClone(occurrence)),
      traces: choices.map(({ occurrence, primary, shared, sharedEvidenceRef, targetEffortRef, comparableLoadRef }) => ({
        occurrenceId: occurrence.id, primary, shared, sharedEvidenceRef, targetEffortRef, comparableLoadRef,
      })),
      volume: metrics.volume, potentialGroupExposures: Object.fromEntries(metrics.exposures), score,
    })),
  };
}
