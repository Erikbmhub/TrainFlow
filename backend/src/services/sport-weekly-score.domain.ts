import type { checkSyntheticRecovery } from "./sport-weekly-recovery.domain.ts";
import type { Need } from "./sport-prescription.types.ts";

export const weeklyScoreVersion = "c3-synthetic-lexicographic-v1";

export const byKey = (a: string, b: string) => a < b ? -1 : Number(a > b);

export type SyntheticWeeklyOptimization = Readonly<{
  version: typeof weeklyScoreVersion;
  sourceRef: string;
  complementarities: readonly Readonly<{
    id: string;
    evidenceRef: string;
    first: string;
    second: string;
    placement: "same_session" | "distinct_sessions";
  }>[];
  continuity: readonly Readonly<{
    occurrenceId: string;
    needId: string;
    evidenceRef: string;
    preferredDay: number;
  }>[];
}>;

export type SyntheticAssignmentScore = Readonly<{
  priorities: readonly [adequacy: number, interference: number, complementarity: number,
    emphasis: number | readonly number[], continuity: number, logistics: number];
  key: string;
}>;

export function validWeeklyOptimization(
  optimization: SyntheticWeeklyOptimization,
  needsByOccurrence: ReadonlyMap<string, readonly string[]>,
  needs: Readonly<Record<string, Need>>,
): boolean {
  const { complementarities, continuity } = optimization;
  const pairIds = new Set(complementarities.map(({ id }) => id));
  const continuityKeys = new Set(continuity.map(({ occurrenceId, needId }) => JSON.stringify([occurrenceId, needId])));
  return optimization.version === weeklyScoreVersion && Boolean(optimization.sourceRef.trim())
    && pairIds.size === complementarities.length && continuityKeys.size === continuity.length
    && complementarities.every(({ id, evidenceRef, first, second, placement }) =>
      id.trim() && evidenceRef.trim() && first !== second && ["same_session", "distinct_sessions"].includes(placement)
      && needsByOccurrence.get(first)?.some((left) => needsByOccurrence.get(second)
        ?.some((right) => needs[left].role !== needs[right].role)))
    && continuity.every(({ occurrenceId, needId, evidenceRef, preferredDay }) =>
      needsByOccurrence.get(occurrenceId)?.includes(needId) && evidenceRef.trim()
      && Number.isSafeInteger(preferredDay) && preferredDay >= 1 && preferredDay <= 7);
}

export function compareSyntheticAssignmentScores(a: SyntheticAssignmentScore, b: SyntheticAssignmentScore): number {
  for (const [index, priority] of a.priorities.entries()) {
    const other = b.priorities[index];
    const left = typeof priority === "number" ? [priority] : priority;
    const right = typeof other === "number" ? [other] : other;
    for (const [position, value] of left.entries()) {
      if (position === right.length) return 1;
      if (value !== right[position]) return value - right[position];
    }
    if (left.length !== right.length) return -1;
  }
  return byKey(a.key, b.key);
}

type Criterion = Readonly<{ id: string; actual: number | null; expected: number }>;

export function scoreSyntheticWeek({
  optimization, days, key, adequacyDeficits, recovery, unknownRecovery, continuity,
  preferredNeeds, emphasis, budgets,
}: {
  optimization: SyntheticWeeklyOptimization;
  days: ReadonlyMap<string, number>;
  key: string;
  adequacyDeficits: readonly Readonly<{ occurrenceId: string; needId: string; evidenceRef: string }>[];
  recovery: ReturnType<typeof checkSyntheticRecovery>;
  unknownRecovery: ReadonlySet<string>;
  continuity: SyntheticWeeklyOptimization["continuity"];
  preferredNeeds: readonly Criterion[];
  emphasis: readonly Readonly<{ region: string; criteria: readonly Criterion[] }>[];
  budgets: readonly Readonly<{ day: number; preparation: number; transitions: number }>[];
}) {
  const interference = recovery.filter(({ id, status }) => status === "INTERFERENCE" && !unknownRecovery.has(id));
  const complementaryDeficits = optimization.complementarities.filter(({ first, second, placement }) =>
    (days.get(first) === days.get(second)) !== (placement === "same_session")).sort((a, b) => byKey(a.id, b.id));
  const unmetNeeds = preferredNeeds.filter(({ actual, expected }) => actual !== null && actual < expected);
  const regionalDeficits = emphasis.map(({ region, criteria }) => ({
    region, criteria,
    deficitDays: criteria.reduce((sum, { expected, actual }) => sum + (actual === null ? 0 : Math.max(0, expected - actual)), 0),
  }));
  const continuityDeficits = continuity.filter(({ occurrenceId, preferredDay }) => days.get(occurrenceId) !== preferredDay);
  const logistics = budgets.map(({ day, preparation, transitions }) => ({ day, preparation, transitions }));
  const priorities = [
    adequacyDeficits.length,
    interference.length,
    complementaryDeficits.length + unmetNeeds.length,
    regionalDeficits.map(({ deficitDays }) => deficitDays),
    continuityDeficits.length,
    logistics.reduce((sum, { preparation, transitions }) => sum + preparation + transitions, 0),
  ] as const;
  return {
    version: weeklyScoreVersion, sourceRef: optimization.sourceRef, priorities, key,
    details: { adequacyDeficits, interference, complementaryDeficits, unmetNeeds, regionalDeficits, continuityDeficits, logistics },
  };
}
