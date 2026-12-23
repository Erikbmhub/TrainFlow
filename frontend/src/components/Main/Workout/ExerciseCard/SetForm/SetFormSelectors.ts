import type { ExerciseHistory } from "../../../../../types/sport.types";
import { MAX_EXTRA_SETS } from "./SetFormMetrics.ts";

export interface SetFormSelection {
  plannedSets: ExerciseHistory[];
  extraSets: ExerciseHistory[];
  nextPlannedSetNumber: number | undefined;
  nextExtraSetNumber: number | undefined;
  isCompleted: boolean;
  isExtraMode: boolean;
  nextSetNumber: number | undefined;
  showForm: boolean;
}

function firstMissingSetNumber(
  registeredNumbers: ReadonlySet<number>,
  first: number,
  count: number,
): number | undefined {
  return Array.from({ length: count }, (_, index) => first + index)
    .find((number) => !registeredNumbers.has(number));
}

export function selectSetPositions(
  registeredSets: readonly ExerciseHistory[],
  plannedSetCount: number,
  extraSlot: number | null,
): SetFormSelection {
  const plannedSets = registeredSets.filter((record) => record.set_number <= plannedSetCount);
  const extraSets = registeredSets.filter((record) => record.set_number > plannedSetCount);
  const registeredNumbers = new Set(registeredSets.map((record) => record.set_number));
  const nextPlannedSetNumber = firstMissingSetNumber(registeredNumbers, 1, plannedSetCount);
  const nextExtraSetNumber = firstMissingSetNumber(
    registeredNumbers,
    plannedSetCount + 1,
    MAX_EXTRA_SETS,
  );
  const isCompleted = nextPlannedSetNumber === undefined;
  const isExtraMode = isCompleted && extraSlot !== null && extraSlot === nextExtraSetNumber;

  return {
    plannedSets,
    extraSets,
    nextPlannedSetNumber,
    nextExtraSetNumber,
    isCompleted,
    isExtraMode,
    nextSetNumber: isExtraMode ? nextExtraSetNumber : nextPlannedSetNumber,
    showForm: !isCompleted || isExtraMode,
  };
}
