import { isDeepStrictEqual } from "node:util";
import { whole } from "./sport-experimental-dose.domain.ts";
import { composeSyntheticWeeklyAssignment, validWeeklyAvailability, type SyntheticWeeklyAssignmentInput } from "./sport-weekly-assignment.domain.ts";
import { evaluateValidatedWeeklySportBudget } from "./sport-weekly-budget.domain.ts";
import { selectWeeklyPrescriptionInventory, type InventorySpace } from "./sport-weekly-inventory.domain.ts";
import { validWeeklyDelivery } from "./sport-weekly-delivery.domain.ts";
import { validSyntheticRecovery } from "./sport-weekly-recovery.domain.ts";
import { weeklyScoreVersion, type SyntheticWeeklyOptimization } from "./sport-weekly-score.domain.ts";

type Input = Pick<SyntheticWeeklyAssignmentInput, "policy" | "registry" | "context" | "availability" | "recovery" | "delivery"> & Readonly<{
  space: InventorySpace;
  limits: Readonly<{ totalAttempts: number; assignmentAttemptsPerInventory: number }>;
  allowedWindows?: readonly Readonly<{ occurrenceId: string; windowIds: readonly string[] }>[];
  optimizeWithinInventory?: boolean;
  complementarities?: SyntheticWeeklyOptimization["complementarities"];
}>;
type Assignment = ReturnType<typeof composeSyntheticWeeklyAssignment>;
type Evaluated = Readonly<{
  rank: number;
  occurrences: readonly Readonly<{ id: string; alternativeId: string; sharedAlternativeIds: readonly string[] }>[];
  status: Assignment["status"];
  optimality?: Extract<Assignment, { status: "FEASIBLE" }>["optimality"];
  attempts: number;
  diagnostics: Assignment["diagnostics"];
}>;

const boundary = { scope: "SYNTHETIC_ONLY", operationallyAuthorized: false, persistableAsPlan: false } as const;
const nonzero = ({ directSets, indirectSets, functionalSets }: {
  directSets: number; indirectSets: number; functionalSets?: number;
}) => Boolean(directSets || indirectSets || functionalSets);

/** Coordinates the independent prescription and placement searches; never alters an admitted dose. */
export function composeSyntheticWeeklyPrescription(input: Input) {
  const { policy, registry, context, availability, recovery, space, limits } = input;
  const opportunities = new Set(space.opportunities.map(({ id }) => id));
  const restrictions = new Map(input.allowedWindows?.map(({ occurrenceId, windowIds }) => [occurrenceId, windowIds]));
  const windowIds = new Set(availability.status === "CONFIRMED" ? availability.windows.map(({ id }) => id) : []);
  const evaluated: Evaluated[] = [];
  let inventoryAttempts = 0;
  let assignmentAttempts = 0;
  let assignmentCalls = 0;
  const budget = () => ({
    ...limits, inventoryAttemptLimit: Math.min(space.maxAttempts, limits.totalAttempts),
    inventoryAttempts, assignmentAttempts, assignmentCalls,
    consumed: inventoryAttempts + assignmentCalls + assignmentAttempts,
  });
  if (!whole(limits.totalAttempts, 0) || !whole(limits.assignmentAttemptsPerInventory, 0) || !whole(space.maxAttempts, 0)
    || !validWeeklyAvailability(availability) || (recovery !== null && !validSyntheticRecovery(recovery, opportunities))
    || (input.delivery && !validWeeklyDelivery(input.delivery, space.snapshotRef, opportunities))
    || restrictions.size !== (input.allowedWindows?.length ?? 0)
    || input.complementarities?.some(({ first, second }) => !opportunities.has(first) || !opportunities.has(second))
    || [...restrictions].some(([id, ids]) => !opportunities.has(id)
      || new Set(ids).size !== ids.length
      || ids.some((id) => !id.trim() || (availability.status === "CONFIRMED" && !windowIds.has(id))))) {
    return { ...boundary, status: "INVALID_INPUT" as const, inventoryStatus: "NOT_EVALUATED" as const,
      distribution: "NOT_ACCREDITED" as const, diagnostics: [{ code: "INVALID_WEEKLY_PRESCRIPTION_INPUT" }], evaluated };
  }
  const selection = selectWeeklyPrescriptionInventory(policy, registry, context,
    { ...space, maxAttempts: budget().inventoryAttemptLimit }, "PLACEMENT_CANDIDATES");
  inventoryAttempts = selection.attempts;
  const summary = <Status extends string, Distribution extends "FEASIBLE" | "NOT_ACCREDITED">(
    status: Status, distribution: Distribution, diagnostics = selection.diagnostics,
  ) => ({
    ...boundary, status, inventoryStatus: selection.status, distribution, diagnostics, evaluated,
    budget: budget(),
    ...(selection.status === "FEASIBLE_INVENTORY" && {
      inventorySearch: selection.search, inventoryEvidenceGap: selection.evidenceGap,
      candidates: selection.inventories.length, unevaluated: selection.inventories.length - evaluated.length,
      rejectedInventoryBranches: selection.rejectedBranches,
    }),
  });
  if (selection.status !== "FEASIBLE_INVENTORY") {
    return summary(selection.status === "INSUFFICIENT_EVIDENCE" ? "INSUFFICIENT_CONTEXT" : selection.status, "NOT_ACCREDITED");
  }
  // These missing facts preclude accreditation for every candidate, without a placement search.
  if (availability.status === "UNKNOWN" || recovery === null) {
    const code = availability.status === "UNKNOWN" ? "AVAILABILITY_UNKNOWN" : "RECOVERY_UNKNOWN";
    return summary("INSUFFICIENT_CONTEXT", "NOT_ACCREDITED", [...selection.diagnostics, { code }]);
  }
  let contextMissing = selection.evidenceGap;
  let searchLimited = selection.search === "LIMIT";
  for (const [index, inventory] of selection.inventories.entries()) {
    if (budget().consumed >= limits.totalAttempts) {
      searchLimited = true;
      break;
    }
    assignmentCalls++;
    const occurrenceIds = new Set(inventory.occurrences.map(({ id }) => id));
    // Rules are scoped to declared opportunities. An omitted opportunity does not occur;
    // all rules whose anchors remain in the inventory are passed to the existing validator.
    const scopedRecovery = { ...recovery, rules: recovery.rules.filter(({ first, second }) =>
      [first, second].every((anchor) => anchor.kind !== "occurrence" || occurrenceIds.has(anchor.id))) };
    const complementarities = (input.complementarities ?? []).filter(({ first, second }) =>
      occurrenceIds.has(first) && occurrenceIds.has(second));
    const optimize = input.optimizeWithinInventory || complementarities.length
      || scopedRecovery.rules.some(({ importance }) => importance === "preferred");
    const assignment = composeSyntheticWeeklyAssignment({
      policy, registry, context, availability, recovery: scopedRecovery,
      delivery: input.delivery && {
        ...input.delivery,
        pairs: input.delivery.pairs.filter(({ components }) => components.every(({ id }) => occurrenceIds.has(id))),
        preparations: input.delivery.preparations.filter(({ id }) => occurrenceIds.has(id)),
      },
      inventory: { ...inventory, occurrences: inventory.occurrences.map((item) => ({
        ...item, allowedWindowIds: restrictions.get(item.id),
      })) },
      maxAttempts: Math.min(limits.assignmentAttemptsPerInventory, limits.totalAttempts - budget().consumed),
      ...(optimize && { optimization: {
        version: weeklyScoreVersion, sourceRef: scopedRecovery.sourceRef,
        complementarities, continuity: [],
      } }),
    });
    assignmentAttempts += assignment.attempts;
    evaluated.push({
      rank: index + 1,
      occurrences: inventory.traces.map(({ occurrenceId, primary, shared }) => ({
        id: occurrenceId, alternativeId: primary.id, sharedAlternativeIds: shared.map(({ id }) => id),
      })),
      status: assignment.status, attempts: assignment.attempts,
      diagnostics: assignment.status === "FEASIBLE" ? assignment.rejectedAlternatives : assignment.diagnostics,
      ...(assignment.status === "FEASIBLE" && { optimality: assignment.optimality }),
    });
    if (assignment.status === "INVALID_INPUT") return summary("INVALID_INPUT", "NOT_ACCREDITED");
    if (assignment.status === "FEASIBLE") {
      const actual = evaluateValidatedWeeklySportBudget(policy, assignment.validation, 1);
      if (actual.status !== "WITHIN_VOLUME_CEILINGS"
        || !isDeepStrictEqual(actual.primaryRoleSets, inventory.volume.primaryRoleSets)
        || actual.technicalUnits !== inventory.volume.technicalUnits
        || !isDeepStrictEqual(actual.credits.filter(nonzero), inventory.volume.credits.filter(nonzero))) {
        return summary("INVALID_INPUT", "NOT_ACCREDITED", [...selection.diagnostics, { code: "ASSIGNED_INVENTORY_VOLUME_MISMATCH" }]);
      }
      return {
        ...summary("FEASIBLE", "FEASIBLE"), optimality: "NOT_PROVEN" as const,
        searchLimited: searchLimited || assignment.optimality === "SEARCH_LIMITED",
        witness: { rank: index + 1, inventory, assignment },
      };
    }
    if (assignment.status === "SEARCH_INCONCLUSIVE") searchLimited = true;
    if (assignment.status === "INSUFFICIENT_CONTEXT") contextMissing = true;
  }
  const status = searchLimited ? "SEARCH_INCONCLUSIVE" : contextMissing ? "INSUFFICIENT_CONTEXT" : "PROVEN_INFEASIBLE";
  return summary(status, "NOT_ACCREDITED");
}
