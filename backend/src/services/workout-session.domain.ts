import { SportError } from "../errors/sport-error.ts";

type Prescription = { id: string; sets: number };
type RecordSet = { workout_exercise_id: string; set_number: number };
type Progress = {
  completedExercises: string[];
  pendingExercises: string[];
  totalExercises: number;
  pendingPlannedSets: number;
  registeredSetCount: number;
  progress: number;
  isCompleted: boolean;
};
type Cursor = { currentCycle: number; nextDay: number };
type ClosureDecision = "finish" | "none" | null;

export const MAX_EXTRA_SETS = 10;

export function validateSetNumber(
  plannedSets: number,
  setNumber: number,
  registeredSetNumbers: number[],
): void {
  if (setNumber > plannedSets + MAX_EXTRA_SETS) {
    throw new SportError(
      "EXTRA_SET_LIMIT_REACHED",
      "Se ha alcanzado el máximo de series adicionales.",
    );
  }

  const registered = new Set(registeredSetNumbers);

  // Una posición ocupada sigue siendo un duplicado aunque haya huecos anteriores.
  if (registered.has(setNumber)) {
    throw new SportError("SET_ALREADY_EXISTS", "Esta serie ya está registrada.");
  }

  for (let n = 1; n < setNumber && n <= plannedSets; n++) {
    if (!registered.has(n)) {
      throw new SportError(
        "PLANNED_SETS_INCOMPLETE",
        "Completa las series planificadas antes de añadir otras.",
      );
    }
  }

  for (let n = plannedSets + 1; n < setNumber; n++) {
    if (!registered.has(n)) {
      throw new SportError(
        "INVALID_EXTRA_SET_NUMBER",
        "Registra primero la serie adicional pendiente.",
      );
    }
  }
}
export function progressOf(exercises: Prescription[], records: RecordSet[]): Progress {
  const slots = new Set(
    records.map((r) => r.workout_exercise_id + ":" + r.set_number),
  );
  const completedExercises: string[] = [];
  const pendingExercises: string[] = [];
  let pendingPlannedSets = 0;
  for (const exercise of exercises) {
    let missing = 0;
    for (let n = 1; n <= exercise.sets; n++) {
      if (!slots.has(exercise.id + ":" + n)) missing++;
    }
    pendingPlannedSets += missing;
    (missing || exercise.sets < 1 ? pendingExercises : completedExercises).push(
      exercise.id,
    );
  }
  const totalExercises = exercises.length;
  return {
    completedExercises,
    pendingExercises,
    totalExercises,
    pendingPlannedSets,
    registeredSetCount: records.length,
    progress: totalExercises
      ? Math.round((100 * completedExercises.length) / totalExercises)
      : 0,
    isCompleted: totalExercises > 0 && !pendingExercises.length,
  };
}

export function cursor(days: number, cycle = 1, day = 0): Cursor {
  return day === days
    ? { currentCycle: cycle + 1, nextDay: 1 }
    : { currentCycle: cycle, nextDay: day + 1 };
}

export function decideClosure(
  current: {
    status: string;
    version: string;
    registeredSetCount: number;
    isCompleted: boolean;
  },
  target: "finished" | "discarded",
  input: {
    expectedVersion: string;
    confirmPartial?: boolean;
    confirmDiscard?: boolean;
  },
  hasNotes = false,
): ClosureDecision {
  if (current.status === target) return null;
  if (current.status !== "active")
    throw new SportError("SESSION_CLOSED", "Ejecución cerrada.");
  if (current.version !== input.expectedVersion)
    throw new SportError(
      "SESSION_VERSION_CONFLICT",
      "Actualiza el progreso antes de confirmar.",
    );
  const empty = !current.registeredSetCount && !hasNotes;
  if (target === "discarded") {
    if (!empty)
      throw new SportError(
        "SESSION_NOT_EMPTY",
        "Hay registros en la ejecución.",
      );
    if (input.confirmDiscard !== true)
      throw new SportError(
        "INVALID_CONFIRMATION",
        "Confirma el descarte.",
      );
    return "none";
  }
  if (empty)
    throw new SportError(
      "EMPTY_SESSION",
      "Puedes descartar la ejecución vacía.",
    );
  if (!current.isCompleted && input.confirmPartial !== true)
    throw new SportError(
      "PARTIAL_CONFIRMATION_REQUIRED",
      "Confirma el cierre parcial.",
    );
  return current.registeredSetCount ? "finish" : "none";
}
