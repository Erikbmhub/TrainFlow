// ======================================================
// BLOQUE 1: IMPORTACIONES
// ======================================================

// Importamos los modelos de Sequelize.
import {
  User,
  TrainingPlan,
  Workout,
  WorkoutExercise,
  Exercise,
  ExerciseHistory,
} from "../models/associations.js";

// Importamos la conexión para gestionar las transacciones.
import { sequelize } from "../config/database.js";

// Importamos el generador de planes.
import { createTrainingPlan } from "./plan-generator.service.js";

// Importamos el servicio de progreso de los entrenamientos.
import { getWorkoutProgress } from "./workout.service.js";

// ======================================================
// BLOQUE 2: CREACIÓN Y CONSULTA DE PLANES
// ======================================================

// 2.1. Creamos un nuevo plan de entrenamiento.
const createPlan = async (parameters, userId) => {
  try {
    // Generamos y guardamos el plan.
    const plan = await createTrainingPlan(parameters, userId);

    // Devolvemos el plan creado.
    return plan;
  } catch (error) {
    throw error;
  }
};
// 2.2. Recuperamos únicamente los planes del usuario autenticado.
const getPlans = async (userId) => {
  if (!userId) {
    throw new Error("El propietario es obligatorio.");
  }

  return await TrainingPlan.findAll({
    where: {
      user_id: userId,
    },
    order: [["created_at", "DESC"]],
  });
};
// 2.3. Recuperamos el plan activo del usuario autenticado.
const getActivePlan = async (userId) => {
  if (!userId) {
    throw new Error("El propietario es obligatorio.");
  }

  return await TrainingPlan.findOne({
    where: {
      user_id: userId,
      status: "active",
    },
  });
};
// ======================================================
// BLOQUE 3: CONSULTA DEL PLAN COMPLETO
// ======================================================

// Recuperamos un plan con sus sesiones y ejercicios.
const getPlanById = async (id, userId) => {
  try {
    if (!userId) {
      throw new Error("El propietario es obligatorio.");
    }

    // Buscamos el plan por identificador y propietario.
    const plan = await TrainingPlan.findOne({
      where: {
        id,
        user_id: userId,
      },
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
// 4.2. Actualizamos el estado de un plan del propio usuario.
const updatePlanStatus = async (id, status, userId) => {
  // Comprobamos que se haya recibido el identificador del propietario.
  if (!userId) {
    throw new Error("El propietario es obligatorio.");
  }

  // Ejecutamos el cambio de estado dentro de una transacción.
  return await sequelize.transaction(async (transaction) => {
    // Bloqueamos el usuario para coordinar sus operaciones deportivas.
    const user = await User.findByPk(userId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    // Comprobamos que el propietario existe.
    if (!user) {
      throw new Error("Plan de entrenamiento no encontrado.");
    }

    // Buscamos el plan por identificador y propietario.
    // Bloqueamos el registro mientras dure la transacción.
    const plan = await TrainingPlan.findOne({
      where: {
        id,
        user_id: userId,
      },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    // Comprobamos que el plan existe y pertenece al usuario.
    if (!plan) {
      throw new Error("Plan de entrenamiento no encontrado.");
    }

    // Comprobamos que la transición de estado esté permitida.
    if (!allowedTransitions[plan.status].includes(status)) {
      throw new Error("Cambio de estado no permitido.");
    }

    // Si queremos reactivar el plan, comprobamos que el usuario
    // no tenga otro plan activo.
    if (status === "active") {
      const activePlan = await TrainingPlan.findOne({
        where: {
          user_id: userId,
          status: "active",
        },
        transaction,
      });

      if (activePlan) {
        throw new Error("Ya existe un plan de entrenamiento activo.");
      }
    }

    // Actualizamos el estado dentro de la misma transacción.
    await plan.update({ status }, { transaction });

    // Devolvemos el plan actualizado.
    return plan;
  });
};
// ======================================================
// BLOQUE 5: RECUPERAR EL PROGRESO DEL PLAN
// ======================================================

const getPlanProgress = async (planId, userId) => {
  try {
    // 5.1. Recuperamos el plan y sus entrenamientos
    // comprobando que pertenecen al usuario.
    const plan = await getPlanById(planId, userId);

    // Comprobamos que el plan existe.
    if (!plan) {
      throw new Error("Plan de entrenamiento no encontrado.");
    }

    // 5.2. Recuperamos los entrenamientos programados.
    const workouts = plan.workouts;

    // 5.3. Recuperamos el progreso de cada entrenamiento.
    const workoutsProgress = await Promise.all(
      workouts.map(async (workout) => {
        const progress = await getWorkoutProgress(workout.id, userId);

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
// BLOQUE 6: ELIMINACIÓN DE PLANES DE ENTRENAMIENTO
// ======================================================

// Eliminamos un plan del propio usuario y sus registros asociados.
const deletePlan = async (id, userId) => {
  // Comprobamos que se haya recibido el identificador del propietario.
  if (!userId) {
    throw new Error("El propietario es obligatorio.");
  }

  // Ejecutamos todas las eliminaciones dentro de una transacción.
  return await sequelize.transaction(async (transaction) => {
    // Bloqueamos el usuario para coordinar sus operaciones deportivas.
    const user = await User.findByPk(userId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    // Comprobamos que el propietario existe.
    if (!user) {
      throw new Error("Plan de entrenamiento no encontrado.");
    }
    // Buscamos el plan por identificador y propietario.
    // Bloqueamos el registro mientras dure la transacción.
    const plan = await TrainingPlan.findOne({
      where: {
        id,
        user_id: userId,
      },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    // Comprobamos que el plan existe y pertenece al usuario.
    if (!plan) {
      throw new Error("Plan de entrenamiento no encontrado.");
    }

    // Recuperamos los entrenamientos asociados al plan.
    const workouts = await Workout.findAll({
      where: {
        plan_id: plan.id,
      },
      attributes: ["id"],
      transaction,
    });

    // Extraemos los identificadores de los entrenamientos.
    const workoutIds = workouts.map((workout) => workout.id);

    // Comprobamos si el plan contiene entrenamientos.
    if (workoutIds.length > 0) {
      // Recuperamos los ejercicios programados.
      const workoutExercises = await WorkoutExercise.findAll({
        where: {
          workout_id: workoutIds,
        },
        attributes: ["id"],
        transaction,
      });

      // Extraemos los identificadores de los ejercicios programados.
      const workoutExerciseIds = workoutExercises.map(
        (exercise) => exercise.id,
      );

      // Eliminamos las series registradas si existen ejercicios programados.
      if (workoutExerciseIds.length > 0) {
        await ExerciseHistory.destroy({
          where: {
            workout_exercise_id: workoutExerciseIds,
          },
          transaction,
        });
      }

      // Eliminamos los ejercicios programados de los entrenamientos.
      await WorkoutExercise.destroy({
        where: {
          workout_id: workoutIds,
        },
        transaction,
      });

      // Eliminamos los entrenamientos asociados al plan.
      await Workout.destroy({
        where: {
          plan_id: plan.id,
        },
        transaction,
      });
    }

    // Eliminamos el plan una vez eliminados sus registros dependientes.
    await plan.destroy({
      transaction,
    });

    // Indicamos que las operaciones de eliminación han finalizado.
    // Sequelize confirmará la transacción al terminar esta función.
    return true;
  });
};
// ======================================================
// BLOQUE 7: EXPORTACIONES
// ======================================================

// Exportamos las funciones de gestión de planes.
export {
  createPlan,
  getPlans,
  getActivePlan,
  getPlanById,
  updatePlanStatus,
  getPlanProgress,
  deletePlan,
};
