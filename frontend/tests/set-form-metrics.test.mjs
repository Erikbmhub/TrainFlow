import test from "node:test";
import assert from "node:assert/strict";
import {
  editConfig,
  fieldConfig,
  getTrackingFields,
  readMetrics,
  trackingFields,
} from "../src/components/Main/Workout/ExerciseCard/SetForm/SetFormMetrics.ts";
import { selectSetPositions } from "../src/components/Main/Workout/ExerciseCard/SetForm/SetFormSelectors.ts";

test("trackingFields conserva las ocho combinaciones públicas", () => {
  assert.deepEqual(Object.keys(trackingFields), [
    "weight_reps", "reps", "time", "distance", "distance_time",
    "weight_distance", "weight_time", "weight_distance_time",
  ]);
  assert.deepEqual(getTrackingFields("weight_reps"), ["weight_kg", "reps"]);
  assert.equal(getTrackingFields("unknown"), undefined);
});

test("readMetrics convierte valores válidos sin perder decimales", () => {
  assert.deepEqual(readMetrics(
    ["weight_kg", "reps", "rpe"],
    { weight_kg: "32.50", reps: "8", rpe: "7.5" },
  ), { weight_kg: 32.5, reps: 8, rpe: 7.5 });
  assert.equal(fieldConfig.weight_kg.step, 0.05);
  assert.equal(editConfig.weight_kg.step, 0.01);
  assert.equal(editConfig.rpe.step, 0.1);
});

for (const [field, value] of [
  ["rpe", ""], ["rpe", "0"], ["rpe", "10.5"],
  ["duration_seconds", "0"], ["reps", "Infinity"],
]) {
  test(`readMetrics rechaza ${field}=${value || "vacío"}`, () => {
    assert.throws(
      () => readMetrics([field], { [field]: value }),
      /no es válido/,
    );
  });
}

const records = (...numbers) => numbers.map((set_number, index) => ({
  id: `record-${index}`,
  set_number,
}));

test("selectSetPositions encuentra la siguiente serie planificada", () => {
  const selection = selectSetPositions(records(1), 3, null);
  assert.deepEqual(selection.plannedSets.map(({ set_number }) => set_number), [1]);
  assert.deepEqual(selection.extraSets, []);
  assert.equal(selection.nextPlannedSetNumber, 2);
  assert.equal(selection.nextExtraSetNumber, 4);
  assert.equal(selection.isCompleted, false);
  assert.equal(selection.nextSetNumber, 2);
  assert.equal(selection.showForm, true);
});

test("selectSetPositions conserva huecos y clasifica adicionales", () => {
  const selection = selectSetPositions(records(1, 3, 5), 3, null);
  assert.deepEqual(selection.plannedSets.map(({ set_number }) => set_number), [1, 3]);
  assert.deepEqual(selection.extraSets.map(({ set_number }) => set_number), [5]);
  assert.equal(selection.nextPlannedSetNumber, 2);
  assert.equal(selection.nextExtraSetNumber, 4);
});

test("selectSetPositions permite abrir la primera adicional libre", () => {
  const selection = selectSetPositions(records(1, 2, 3, 4, 6), 3, 5);
  assert.equal(selection.isCompleted, true);
  assert.equal(selection.isExtraMode, true);
  assert.equal(selection.nextSetNumber, 5);
  assert.equal(selection.showForm, true);
});

test("selectSetPositions representa listas vacías, eliminaciones y límite adicional", () => {
  const empty = selectSetPositions([], 3, null);
  assert.equal(empty.nextPlannedSetNumber, 1);
  assert.equal(empty.isCompleted, false);

  const afterDelete = selectSetPositions(records(1, 3), 3, null);
  assert.equal(afterDelete.nextPlannedSetNumber, 2);

  const complete = selectSetPositions(records(1, 2, 3), 3, null);
  assert.equal(complete.nextPlannedSetNumber, undefined);
  assert.equal(complete.nextExtraSetNumber, 4);
  assert.equal(complete.showForm, false);

  const maxed = selectSetPositions(records(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13), 3, null);
  assert.equal(maxed.nextExtraSetNumber, undefined);
  assert.equal(maxed.showForm, false);
});
