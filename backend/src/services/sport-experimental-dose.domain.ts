import type { PrescriptionExercise } from "./sport-prescription.types.ts";
import { validResistanceLoad, validResistanceRepetitions } from "./sport-prescription-validation.domain.ts";
import type { QuantitativeBand } from "./sport-quantitative-bands.ts";

type ExerciseDose =
  | Pick<Extract<PrescriptionExercise, { method: "resistance" }>, "method" | "repetitions" | "load" | "targetRpe">
  | Pick<Extract<PrescriptionExercise, { method: "technical" }>, "method" | "discipline">;

export type ExperimentalDose = Readonly<{
  combinationRef: string;
  dose: ExerciseDose;
  relativePercent?: number;
  sets: number;
  workSeconds: number;
  pauseSeconds: number;
  transitionSeconds: number;
}>;

export function experimentalDoseKey(offer: ExperimentalDose): string {
  const { dose } = offer;
  const effort = dose.method === "technical" ? [dose.method, dose.discipline]
    : [dose.method, dose.repetitions.min, dose.repetitions.max, dose.targetRpe?.scale, dose.targetRpe?.value,
      dose.load.unit, dose.load.unit === "kg" ? dose.load.value : null, dose.load.unit === "kg" ? dose.load.basis : null];
  return JSON.stringify([effort, offer.relativePercent, offer.sets, offer.workSeconds, offer.pauseSeconds, offer.transitionSeconds]);
}

export function whole(value: number, min: number): boolean {
  return Number.isSafeInteger(value) && value >= min;
}

export function inRange(value: number, range: readonly [number, number]): boolean {
  return Number.isFinite(value) && value >= range[0] && value <= range[1];
}

export function validExperimentalDose(offer: ExperimentalDose, band: QuantitativeBand): boolean {
  if (!offer.combinationRef.trim() || !whole(offer.workSeconds, 1)
    || !whole(offer.transitionSeconds, 0) || !whole(offer.sets, 1) || !inRange(offer.sets, band.sets)
    || !whole(offer.pauseSeconds, 0) || !inRange(offer.pauseSeconds, band.pauseSeconds)) return false;

  if (offer.dose.method === "technical") {
    return offer.dose.discipline === "resistance" && offer.relativePercent === undefined
      && Boolean(band.workSeconds && inRange(offer.workSeconds, band.workSeconds));
  }
  const { repetitions, targetRpe, load } = offer.dose;
  return Boolean(load && validResistanceLoad(load) && band.reps && repetitions && validResistanceRepetitions(repetitions)
    && inRange(repetitions.min, band.reps) && inRange(repetitions.max, band.reps)
    && band.targetRpe && targetRpe?.scale === "rir_rpe" && inRange(targetRpe.value, band.targetRpe)
    && (offer.relativePercent === undefined
      || (load.unit === "kg" && band.relativePercent && inRange(offer.relativePercent, band.relativePercent))));
}
