import { quantitativeHypotheses } from "./sport-quantitative-bands.ts";
import type { PrescriptionBlock, TracedPrescriptionExercise } from "./sport-prescription.types.ts";

type Anchor = Readonly<{ id: string; combinationRef: string }>;
type Preparation = Anchor & Readonly<{
  evidenceRef: string;
  sets: readonly Readonly<{ repetitions: number; workSeconds: number; pauseAfterSeconds: number }>[];
  transitionSeconds: number;
}>;
type Pair = Readonly<{
  components: readonly [Anchor, Anchor];
  evidenceRef: string;
  betweenComponentsSeconds: number;
  betweenRoundsSeconds: number;
  transitionAfterSeconds: number;
}>;

export type SyntheticWeeklyDelivery = Readonly<{
  snapshotRef: string;
  pairs: readonly Pair[];
  preparations: readonly Preparation[];
}>;

const nonnegative = (seconds: number) => Number.isSafeInteger(seconds) && seconds >= 0;
const anchorKey = ({ id, combinationRef }: Anchor) => JSON.stringify([id, combinationRef]);

export function validWeeklyDelivery(delivery: SyntheticWeeklyDelivery, snapshotRef: string, ids: ReadonlySet<string>) {
  const pairAnchors = delivery.pairs.flatMap(({ components }) => components);
  return delivery.snapshotRef === snapshotRef
    && new Set(pairAnchors.map(anchorKey)).size === pairAnchors.length
    && new Set(delivery.preparations.map(anchorKey)).size === delivery.preparations.length
    && [...pairAnchors, ...delivery.preparations].every(({ id, combinationRef }) => ids.has(id) && combinationRef.trim())
    && delivery.pairs.every(({ components: [first, second], evidenceRef, betweenComponentsSeconds,
      betweenRoundsSeconds, transitionAfterSeconds }) =>
      first.id !== second.id && evidenceRef.trim() && betweenComponentsSeconds > 0
      && [betweenComponentsSeconds, betweenRoundsSeconds, transitionAfterSeconds].every(nonnegative))
    && delivery.preparations.every(({ evidenceRef, sets, transitionSeconds }) =>
      evidenceRef.trim() && nonnegative(transitionSeconds) && sets.length > 0
      && sets.every(({ repetitions, workSeconds, pauseAfterSeconds }) => Number.isSafeInteger(repetitions)
        && repetitions > 0 && nonnegative(workSeconds) && workSeconds > 0 && nonnegative(pauseAfterSeconds)
        && pauseAfterSeconds > 0));
}

type TracedBlock = PrescriptionBlock<TracedPrescriptionExercise>;
type Straight = Extract<TracedBlock, { method: "straight" }>;
type Item<Window> = Readonly<{
  id: string;
  block: Straight;
  allowed: readonly Window[];
  role: string;
}>;

function pairedBlock(pair: Pair, first: Item<unknown>, second: Item<unknown>): TracedBlock | undefined {
  const { rounds, reps, pauseSeconds, targetRpe } = quantitativeHypotheses.superset;
  const inside = (value: number, [min, max]: readonly [number, number]) => value >= min && value <= max;
  const components = [first.block.exercise, second.block.exercise] as const;
  const count = components[0].sets.length;
  if (!inside(count, rounds) || !inside(pair.betweenRoundsSeconds, pauseSeconds)
    || ![first, second].every(({ role, block }) => role === "volume"
      && block.exercise.method === "resistance" && block.exercise.sets.length === count
      && inside(block.exercise.repetitions.min, reps) && inside(block.exercise.repetitions.max, reps)
      && block.exercise.targetRpe?.scale === "rir_rpe" && inside(block.exercise.targetRpe.value, targetRpe)
      && pair.betweenRoundsSeconds >= block.betweenRoundsSeconds
      && pair.transitionAfterSeconds >= block.transitionAfterSeconds)) return;
  return {
    method: "superset", components, compatibilityEvidenceRef: pair.evidenceRef,
    betweenComponentsSeconds: pair.betweenComponentsSeconds, betweenRoundsSeconds: pair.betweenRoundsSeconds,
    transitionAfterSeconds: pair.transitionAfterSeconds,
  };
}

/** Materializes blocks only from selected exact offers; placement remains the weekly assigner's job. */
export function weeklyDeliveryBlocks<Window extends Readonly<{ id: string }>>(
  items: readonly Item<Window>[], delivery?: SyntheticWeeklyDelivery,
) {
  const key = ({ id, block }: Item<Window>) => anchorKey({ id, combinationRef: block.exercise.occurrence.combinationRef });
  const selected = new Map(items.map((item) => [key(item), item]));
  const preparationByOffer = new Map(delivery?.preparations.map((preparation) => [anchorKey(preparation), preparation]));
  const preparations: (Preparation & { seconds: number })[] = [];
  for (const [offer, item] of selected) {
    const preparation = preparationByOffer.get(offer);
    if (!preparation) continue;
    if (item.role !== "strength") return { issue: "PREPARATION_REQUIRES_STRENGTH_OFFER" } as const;
    const seconds = preparation.sets.reduce((sum, set) => sum + set.workSeconds + set.pauseAfterSeconds,
      preparation.transitionSeconds);
    if (!Number.isSafeInteger(seconds)) return { issue: "INVALID_PREPARATION_TIME" } as const;
    preparations.push({ ...preparation, seconds });
  }
  const pairs = new Map<string, { block: TracedBlock; ids: string[]; allowed: Window[] }>();
  const secondIds = new Set<string>();
  for (const pair of delivery?.pairs ?? []) {
    const [first, second] = pair.components.map((anchor) => selected.get(anchorKey(anchor)));
    if (!first || !second) continue;
    const block = pairedBlock(pair, first, second);
    if (!block) return { issue: "INCOMPATIBLE_SUPERSET_DOSE" } as const;
    const allowed = first.allowed.filter(({ id }) => second.allowed.some((window) => window.id === id));
    pairs.set(first.id, { block, ids: [first.id, second.id], allowed });
    secondIds.add(second.id);
  }
  const blocks = items.filter(({ id }) => !secondIds.has(id)).map((item) => ({
    ...(pairs.get(item.id) ?? { block: item.block, ids: [item.id], allowed: item.allowed }),
    preparationSeconds: preparations.find(({ id }) => id === item.id)?.seconds ?? 0,
    // Keep strength work first; control and paired accessories follow the straight resistance work.
    order: item.role === "strength" ? 0 : item.role === "functional" || pairs.has(item.id) ? 2 : 1,
  }));
  return { blocks, preparations };
}
