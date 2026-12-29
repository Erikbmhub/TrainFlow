import { parentPort, workerData } from "node:worker_threads";
import { readFileSync } from "node:fs";
import { cuerpoGriegoD3, d3Request, previewMatrix } from "../data/sport-preview-d3.js";
import { composeSyntheticWeeklyAssignment } from "./sport-weekly-assignment.domain.ts";
import { resolveSportPolicy } from "./sport-policy-resolution.domain.ts";

const boundary = { operationallyAuthorized: false, persistableAsPlan: false };

function preview(selection) {
  const policy = resolveSportPolicy({ ...selection, phase: "habitual" }, previewMatrix());
  if (policy.status !== "POLICY_RESOLVED") {
    if (policy.reason === "DOCUMENTARY_POLICY_UNRESOLVED") throw new Error("Invalid preview matrix");
    return { httpStatus: 400, body: { code: "INVALID_PREVIEW_PARAMETERS", diagnostics: [{ code: policy.reason }] } };
  }
  const normalized = { ...selection, phase: policy.phase, profile: {
    kind: policy.personalization.productProfile, emphasis: policy.personalization.emphasis,
  } };
  if (["objective", "level", "minutes", "sessions"].some((key) => selection[key] !== d3Request[key])
    || normalized.profile.kind !== d3Request.profile.kind) {
    return { httpStatus: 200, body: {
      ...boundary, selection: normalized, status: "SCENARIO_UNAVAILABLE", diagnostics: [{ code: "NO_COMPATIBLE_SCENARIO" }],
    } };
  }
  const input = cuerpoGriegoD3(policy);
  const result = composeSyntheticWeeklyAssignment(input);
  if (result.status === "INVALID_INPUT") throw new Error("Invalid server preview scenario");
  const common = { ...boundary, selection: normalized, scenarioVersion: input.inventory.version, status: result.status };
  if (result.status !== "FEASIBLE") {
    return { httpStatus: 200, body: { ...common, diagnostics: result.diagnostics.map(({ code }) => ({ code })) } };
  }
  const catalog = JSON.parse(readFileSync(new URL("../data/catalog/exercises.json", import.meta.url), "utf8"));
  const names = new Map(catalog.map(({ external_id, name }) => [`kinetic:${external_id}`, name]));
  const journeys = result.journeySchedule.map(({ journeyId, day }) => {
    const session = result.draft.weeks[0].sessions.find((entry) => entry.day === day);
    const budget = result.validation.weeks[0].budgets.find((entry) => entry.day === day);
    return { id: journeyId, durationSeconds: budget.total, exercises: session.blocks.map((block) => {
      if (block.method !== "straight") throw new Error("Unsupported preview block");
      const { exercise } = block;
      const name = names.get(exercise.occurrence.candidate.identity.id);
      if (!name) throw new Error("Missing preview catalog name");
      return {
        name, method: exercise.method, sets: exercise.sets.length,
        workSecondsPerSet: exercise.sets.map(({ workSeconds }) => workSeconds),
        restSeconds: block.betweenRoundsSeconds,
        ...(exercise.method === "resistance" && {
          repetitions: exercise.repetitions, load: exercise.load, targetRpe: exercise.targetRpe,
        }),
      };
    }) };
  });
  return { httpStatus: 200, body: { ...common, optimality: result.optimality, journeys, diagnostics: [] } };
}

parentPort.postMessage(preview(workerData));
