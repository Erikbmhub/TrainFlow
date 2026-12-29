import { selectionCandidateKey } from "./exercise-selection.domain.ts";
import { prepareSportCandidates, type CandidatePreparationContext } from "./sport-candidate-preparation.domain.ts";
import type { DocumentaryConfigurationRegistry } from "./sport-objective-policy-review.domain.ts";
import type { ResolvedSportPolicy } from "./sport-policy-resolution.domain.ts";
import { resolveWeeklySportBudget } from "./sport-weekly-budget.domain.ts";

const boundary = {
  scope: "SYNTHETIC_ONLY", operationallyAuthorized: false, persistableAsPlan: false,
} as const;

export function prescriptionAlternativeId(candidateKey: string, needId: string, combinationRef: string): string {
  return JSON.stringify([candidateKey, needId, combinationRef]);
}

/** Projects the admitted offers without inventing doses, combining roles or assigning days. */
export function preparePrescriptionAlternatives(
  policy: ResolvedSportPolicy, registry: DocumentaryConfigurationRegistry, context: CandidatePreparationContext,
) {
  const prepared = prepareSportCandidates(policy, registry, context);
  if (prepared.status === "CANDIDATES_NOT_PREPARED") {
    return { ...boundary, status: "NOT_PREPARED" as const, alternatives: [], diagnostics: prepared.diagnostics };
  }

  const budget = resolveWeeklySportBudget(policy);
  const patterns = new Map(budget.patterns.map((pattern) => [pattern.id, pattern]));
  const diagnostics = [...prepared.diagnostics];
  const alternatives = prepared.options.flatMap(({ candidate, relations }) => {
    const candidateKey = selectionCandidateKey(candidate);
    return relations.flatMap((relation) => {
      const { needId, stimulusId, family } = relation;
      if (!family || !relation.offers.length) return [];
      const pattern = patterns.get(needId);
      return relation.offers.flatMap((offer) => {
        const method = pattern?.methods.find((item) => item.method === offer.method);
        // The F.2 method bands project the same resolved bands already validated by preparation.
        if (!pattern || pattern.stimulusId !== stimulusId || !method || offer.hypothesisVersion !== budget.quantitativeVersion) {
          diagnostics.push({ code: "DOSE_METHOD_OR_VERSION_UNSUPPORTED", needId, candidateKey });
          return [];
        }
        return [structuredClone({
          id: prescriptionAlternativeId(candidateKey, needId, offer.combinationRef),
          candidate, family, needId, stimulusId, role: pattern.role,
          importance: pattern.importance, purpose: pattern.purpose,
          offer,
          eligibility: "ACCREDITED_IN_SYNTHETIC_CONTEXT" as const,
          doseOrigin: "SYNTHETIC" as const,
          realDoseAccreditation: "PENDING" as const,
          trace: {
            snapshotRef: context.facts.snapshotRef, policy: budget.sourcePolicy,
            adequacy: relation.adequacy, priorityEvidenceRef: relation.priorityEvidenceRef,
            eligibilityEvidenceRefs: [...relation.eligibilityEvidenceRefs].sort(),
            continuityEvidenceRef: relation.continuityEvidenceRef,
            band: method.band, condition: method.condition, rationale: method.rationale,
          },
        })];
      });
    });
  });
  const covered = new Set(alternatives.map(({ needId }) => needId));
  const pending = budget.patterns.filter(({ id }) => !covered.has(id)).map(({ id, importance }) => ({ needId: id, importance }));
  return {
    ...boundary, status: alternatives.length ? "SYNTHETIC_ALTERNATIVES" as const : "PENDING" as const,
    alternatives, pending, diagnostics,
  };
}
