import { composeSyntheticWeeklyAssignment } from "../../src/services/sport-weekly-assignment.domain.ts";
import { evaluateValidatedWeeklySportBudget } from "../../src/services/sport-weekly-budget.domain.ts";
import { weeklyScoreVersion } from "../../src/services/sport-weekly-score.domain.ts";
import { evidenceFor } from "./sport-policy-context.fixture.js";
import { weeklyInventoryFixture } from "./sport-weekly-inventory.fixture.js";

export function lowerBodyQualityScenarios() {
  const input = weeklyInventoryFixture({ minutes: 60 });
  const { inventory, context, policy, availability, recovery } = input;
  const byId = new Map(inventory.occurrences.map((item) => [item.id, item]));
  const posterior = context.facts.evidence.find(({ scope }) => scope.needId === "POSTERIOR:volume");
  const force = evidenceFor(policy, context, "POSTERIOR:strength", posterior.candidate.configuration.id);
  force.doses = posterior.doses.map((dose) => ({ ...dose, method: "force" }));
  context.facts.evidence.push(force);
  for (const id of ["P1", "P2"]) {
    const item = byId.get(id);
    item.additionalNeedIds = [item.needId];
    item.needId = "POSTERIOR:strength";
  }
  const groups = [["U1", "T1"], ["L1", "P1", "F1"], ["U2", "T2"], ["L2", "P2", "F2"]];
  const days = [1, 2, 4, 6];
  availability.windows = availability.windows.filter(({ day }) => days.includes(day));
  groups.forEach((ids, index) => ids.forEach((id) => { byId.get(id).allowedWindowIds = [`d${days[index]}`]; }));
  const consecutivePairs = [["L1", "L2"], ["P1", "P2"]];
  recovery.rules = consecutivePairs.map(([first, second]) => ({
    id: `gap:${first}`, evidenceRef: `fixture:gap:${first}`, minGapSeconds: 86400,
    first: { kind: "occurrence", id: first }, second: { kind: "occurrence", id: second },
  }));
  context.facts.continuityByNeed = Object.fromEntries(consecutivePairs.map(([id]) => {
    const { needId, candidate } = byId.get(id);
    return [needId, { ...candidate, comparability: "CONFIRMED", evidenceRef: `fixture:comparable:${needId}` }];
  }));
  input.optimization = {
    version: weeklyScoreVersion, sourceRef: "fixture:F4.2",
    complementarities: [["L1", "P1"], ["L2", "P2"]].map(([first, second]) => ({
      id: `pair:${first}`, first, second, evidenceRef: `fixture:pair:${first}`, placement: "same_session",
    })),
    continuity: consecutivePairs.flatMap((pair) => pair.map((id, index) => {
      const { needId } = byId.get(id);
      return { occurrenceId: id, needId, evidenceRef: `fixture:comparable:${needId}`, preferredDay: index ? 6 : 2 };
    })),
  };
  const variants = [
    ["rodilla → posterior", ["L1", "P1", "F1"], ["P2", "L2", "F2"]],
    ["posterior → rodilla", ["P1", "L1", "F1"], ["L2", "P2", "F2"]],
    ["repetición comparable", groups[1], groups[3]],
  ];
  return variants.map(([name, lowerA, lowerB]) => {
    const journeys = [groups[0], lowerA, groups[2], lowerB].map((occurrenceIds, index) =>
      ({ id: `A${index + 1}`, occurrenceIds }));
    return { name, input: { ...input, journeys } };
  });
}

export function compareLowerBodyQuality() {
  return lowerBodyQualityScenarios().map(({ name, input }) => {
    const assignment = composeSyntheticWeeklyAssignment(input);
    if (assignment.status !== "FEASIBLE") throw new Error(`${name}: ${assignment.status}`);
    const volume = evaluateValidatedWeeklySportBudget(input.policy, assignment.validation, 1);
    return { name, assignment, volume, orderAssessment: "OBSERVED_ONLY" };
  });
}
