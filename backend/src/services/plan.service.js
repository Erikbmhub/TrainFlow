// ======================================================
// BLOQUE 1: IMPORTACIONES
// ======================================================

// Importamos los modelos de Sequelize.
import {
  TrainingPlan,
  Workout,
  WorkoutExercise,
  Exercise,
} from "../models/associations.js";

// Importamos el generador de planes.
import { createTrainingPlan } from "./plan-generator.service.js";

// Importamos el servicio de progreso de los entrenamientos.
import { getWorkoutProgress } from "./workout.service.js";

// ======================================================
// BLOQUE 2: CREACIÓN Y CONSULTA DE PLANES
// ======================================================

// 2.1. Creamos un nuevo plan de entrenamiento.
const createPlan = async (parameters) => {
  try {
    // Generamos y guardamos el plan.
    const plan = await createTrainingPlan(parameters);

    // Devolvemos el plan creado.
    return plan;
  } catch (error) {
    throw error;
  }
};
// 2.2. Recuperamos todos los planes de entrenamiento.
const getPlans = async () => {
  try {
    // Consultamos los planes ordenados por fecha de creación.
    const plans = await TrainingPlan.findAll({
      order: [["created_at", "DESC"]],
    });

    // Devolvemos el listado de planes.
    return plans;
  } catch (error) {
    throw error;
  }
};
// 2.3. Recuperamos el plan de entrenamiento activo.
const getActivePlan = async () => {
  try {
    // Buscamos el plan cuyo estado sea activo.
    const plan = await TrainingPlan.findOne({
      where: { status: "active" },
    });

    // Devolvemos el plan activo o null si no existe.
    return plan;
  } catch (error) {
    throw error;
  }
};
// ======================================================
// BLOQUE 3: CONSULTA DEL PLAN COMPLETO
// ======================================================

// Recuperamos un plan con sus sesiones y ejercicios.
const getPlanById = async (id) => {
  try {
    // Buscamos el plan mediante su clave primaria.
    const plan = await TrainingPlan.findByPk(id, {
      // Incluimos las sesiones asociadas.
      include: [
        {
          model: Workout,
          as: "workouts",
          include: [
            {
              model: WorkoutExercise,
              as: "workoutExercises",
              include: [
                {
                  model: Exercise,
                  as: "exercise",
                },
              ],
            },
          ],
        },
      ],

      // Ordenamos las sesiones y sus ejercicios.
      order: [
        [{ model: Workout, as: "workouts" }, "day_number", "ASC"],
        [
          { model: Workout, as: "workouts" },
          { model: WorkoutExercise, as: "workoutExercises" },
          "exercise_order",
          "ASC",
        ],
      ],
    });

    // Devolvemos el plan completo o null si no existe.
    return plan;
  } catch (error) {
    throw error;
  }
};
// ======================================================
// BLOQUE 4: GESTIÓN DE LOS ESTADOS DEL PLAN
// ======================================================

// 4.1. Definimos las transiciones de estado permitidas.
const allowedTransitions = {
  active: ["paused", "completed", "abandoned"],
  paused: ["active", "abandoned"],
  completed: [],
  abandoned: [],
};
// 4.2. Actualizamos el estado de un plan.
const updatePlanStatus = async (id, status) => {
  try {
    // Buscamos el plan mediante su identificador.
    const plan = await TrainingPlan.findByPk(id);

    // Comprobamos que el plan exista.
    if (!plan) {
      throw new Error("Plan de entrenamiento no encontrado.");
    }

    // Comprobamos que la transición esté permitida.
    if (!allowedTransitions[plan.status].includes(status)) {
      throw new Error("Cambio de estado no permitido.");
    }

    // Si queremos reactivar el plan, comprobamos
    // que no exista otro plan activo.
    if (status === "active") {
      const activePlan = await getActivePlan();

      if (activePlan) {
        throw new Error("Ya existe un plan de entrenamiento activo.");
      }
    }

    // Actualizamos el estado en PostgreSQL.
    await plan.update({ status });

    // Devolvemos el plan actualizado.
    return plan;
  } catch (error) {
    throw error;
  }
};
// ======================================================
// BLOQUE 5: RECUPERAR EL PROGRESO DEL PLAN
// ======================================================

const getPlanProgress = async (planId) => {
  try {
    // 5.1. Recuperamos el plan y sus entrenamientos.
    const plan = await getPlanById(planId);

    // Comprobamos que el plan existe.
    if (!plan) {
      throw new Error("Plan de entrenamiento no encontrado.");
    }

    // 5.2. Recuperamos los entrenamientos programados.
    const workouts = plan.workouts;

    // 5.3. Recuperamos el progreso de cada entrenamiento.
    const workoutsProgress = await Promise.all(
      workouts.map(async (workout) => {
        const progress = await getWorkoutProgress(workout.id);

        return {
          workoutId: workout.id,
          dayNumber: workout.day_number,
          name: workout.name,
          ...progress,
        };
      }),
    );

    // 5.4. Recuperamos las sesiones completadas.
    const completedSessions = workoutsProgress.flatMap((workout) =>
      workout.sessions
        .filter((session) => session.isCompleted)
        .map((session) => ({
          workoutId: workout.workoutId,
          dayNumber: workout.dayNumber,
          sessionUuid: session.sessionUuid,
          startedAt: session.startedAt,
          lastPerformedAt: session.lastPerformedAt,
        })),
    );

    // 5.5. Ordenamos las sesiones por fecha de finalización.
    completedSessions.sort(
      (a, b) => new Date(a.lastPerformedAt) - new Date(b.lastPerformedAt),
    );

    // 5.6. Calculamos el ciclo deportivo actual.

    // Recuperamos el número de días programados.
    const daysPerCycle = plan.days_per_cycle;

    // Inicializamos el primer ciclo y el primer día.
    let currentCycle = 1;
    let nextDay = 1;

    // Almacenamos la última fecha de finalización válida.
    let lastCompletedAt = null;

    // Recorremos las sesiones completadas cronológicamente.
    for (const session of completedSessions) {
      // Ignoramos las sesiones realizadas fuera de orden.
      if (session.dayNumber !== nextDay) {
        continue;
      }

      // Ignoramos las sesiones iniciadas antes de completar
      // el entrenamiento anterior.
      if (
        lastCompletedAt &&
        new Date(session.startedAt) < new Date(lastCompletedAt)
      ) {
        continue;
      }

      // Guardamos la fecha de finalización válida.
      lastCompletedAt = session.lastPerformedAt;

      // Avanzamos al siguiente día.
      nextDay++;

      // Si terminamos todos los días, iniciamos otro ciclo.
      if (nextDay > daysPerCycle) {
        currentCycle++;
        nextDay = 1;
      }
    }

    // 5.7. Identificamos el siguiente entrenamiento.
    const nextWorkout = workoutsProgress.find(
      (workout) => workout.dayNumber === nextDay,
    );

    // 5.8. Recuperamos la sesión pendiente del ciclo actual.
    let activeSession = nextWorkout?.activeSession ?? null;

    // Descartamos sesiones anteriores al último
    // entrenamiento completado.
    if (
      activeSession &&
      lastCompletedAt &&
      new Date(activeSession.startedAt) < new Date(lastCompletedAt)
    ) {
      activeSession = null;
    }

    // 5.9. Construimos la respuesta del progreso del plan.
    return {
      planId,
      daysPerCycle,
      currentCycle,
      nextDay,
      completedDays: nextDay - 1,
      lastCompletedAt,

      // Calculamos el porcentaje completado del ciclo.
      progress: Math.round(((nextDay - 1) / daysPerCycle) * 100),

      // Devolvemos el siguiente entrenamiento.
      nextWorkout: nextWorkout
        ? {
            id: nextWorkout.workoutId,
            name: nextWorkout.name,
            dayNumber: nextWorkout.dayNumber,
            totalExercises: nextWorkout.totalExercises,
          }
        : null,

      // Devolvemos la sesión pendiente de continuar.
      activeSession,
    };
  } catch (error) {
    throw error;
  }
};
// ======================================================
// BLOQUE 6: EXPORTACIONES
// ======================================================

// Exportamos las funciones de gestión de planes.
export {
  createPlan,
  getPlans,
  getActivePlan,
  getPlanById,
  updatePlanStatus,
  getPlanProgress,
};
