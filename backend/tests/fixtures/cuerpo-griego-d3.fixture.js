import { composeSyntheticWeeklyAssignment } from "../../src/services/sport-weekly-assignment.domain.ts";
import { cuerpoGriegoD3 } from "../../src/data/sport-preview-d3.js";

export { cuerpoGriegoD3 };

if (import.meta.main) {
  const result = composeSyntheticWeeklyAssignment(cuerpoGriegoD3());
  if (result.status !== "FEASIBLE") {
    console.log(JSON.stringify(result, null, 2));
    process.exitCode = 1;
  } else {
    const week = result.validation.weeks[0];
    for (const { journeyId, day } of result.journeySchedule) {
      const session = result.draft.weeks[0].sessions.find((entry) => entry.day === day);
      console.log(`${journeyId}: ${week.budgets.find((entry) => entry.day === day).total} s`);
      for (const { exercise, betweenRoundsSeconds } of session.blocks) {
        const detail = exercise.method === "technical" ? "técnico, sin RPE ni reps" :
          `${exercise.repetitions.min} reps, RPE ${exercise.targetRpe.value}, ${exercise.load.value} kg (${exercise.load.basis})`;
        console.log(`  ${exercise.occurrence.id}: ${exercise.sets.length} × ${exercise.sets[0].workSeconds} s, ${detail}, pausa ${betweenRoundsSeconds} s`);
      }
    }
    console.log(JSON.stringify({
      status: result.status, optimality: result.optimality, attempts: result.attempts,
      operationallyAuthorized: result.operationallyAuthorized, persistableAsPlan: result.persistableAsPlan,
      work: week.workByMethod, score: result.score.details,
      required: result.validation.completeness.weeks[0].criteria.filter(({ importance }) => importance === "required"),
    }, null, 2));
  }
}
