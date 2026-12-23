import type { Dose, Level } from "./period.ts";

type RecordSet = { set_number: number; reps: number; weight_kg: string | number; rpe: number };
type Reference = { cycleNumber: number; status: string; registeredSets: RecordSet[] };

export function roundDown(kg: number, step = 0.05) {
  if (!Number.isFinite(kg) || !Number.isFinite(step) || step <= 0) throw new RangeError();
  const result = Number((Math.floor((kg + 1e-9)/step)*step).toFixed(2));
  return result <= kg + 1e-9 ? result : 0;
}

// El llamador limita a un mismo ejercicio programado, usuario, plan y material.
export function suggest(schedule: Dose[], week: number, level: Level, history: Reference[], step?: number) {
  const target = schedule[week-1];
  if (!target || target.bodyweight || !["strength","hypertrophy"].includes(target.method) || !target.reps || !target.target_rpe) return null;
  const previous = history.filter(h => h.status === "finished" && h.cycleNumber < week &&
    h.cycleNumber % 4 !== 0 && h.registeredSets.length).sort((a,b)=>b.cycleNumber-a.cycleNumber)[0];
  if (!previous) return null;
  const prior = schedule[previous.cycleNumber-1];
  if (!prior || prior.method !== target.method || prior.reps !== target.reps || !prior.target_rpe) return null;
  const sets = previous.registeredSets.filter(r => r.set_number <= prior.sets);
  const kg = Number(sets[0]?.weight_kg);
  if (!(kg > 0) || !Number.isFinite(kg) || sets.length !== prior.sets ||
      sets.some(r => Number(r.weight_kg) !== kg || !(r.rpe >= 1 && r.rpe <= 10) || !(r.reps > 0)) ||
      !Array.from({length:prior.sets},(_,i)=>sets.some(r=>r.set_number===i+1)).every(Boolean)) return null;
  const peak = Math.max(...sets.map(r=>Number(r.rpe)));
  const limit = Math.min(prior.target_rpe,target.target_rpe);
  const down = week % 4 === 0;
  const missed = sets.some(r=>r.reps < target.reps!);
  const factor = down ? 0.9 : missed || peak > limit ? 0.95 :
    peak <= limit-1 ? (level === "expert" && peak <= limit-2 ? 1.05 : 1.025) : 1;
  const weight = roundDown(kg*factor,step);
  if (!weight || (factor >= 1 && weight < kg)) return null;
  const reason = down ? "Descarga" : missed ? "Repeticiones incompletas" :
    peak > limit ? "Esfuerzo elevado" : weight > kg ? "Series completas con margen" : "Mantén la carga";
  return { weight, approximate:step === undefined, reason:reason + " · referencia de la semana " + previous.cycleNumber };
}
