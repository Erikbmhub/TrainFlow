/** @typedef {import("../types/sport.types.ts").UUID} UUID */
/** @typedef {import("../types/sport.types.ts").CreatePlanInput} CreatePlanInput */
/** @typedef {import("../types/sport.types.ts").PlanStatus} PlanStatus */
/** @typedef {import("../types/sport.types.ts").TrainingPlan} TrainingPlan */
/** @typedef {import("../types/sport.types.ts").PlanProgress} PlanProgress */

// ======================================================
// BLOQUE 1: IMPORTACIONES
// ======================================================

// Importamos los modelos de Sequelize.
import {
  User,
  ExerciseSessionNote,
  WorkoutSession,
  TrainingPlan,
  Workout,
  WorkoutExercise,
  Exercise,
  ExerciseHistory,
} from "../models/associations.js";

// Importamos la conexión para gestionar las transacciones.
import { sequelize } from "../config/database.js";

// Importamos el generador de planes.
import { createTrainingPlan as createPlanGenerator } from "./plan-generator.service.js";

import { SportError } from "../errors/sport-error.ts";
import { activePlanExists, planNotFound, rethrowPlanConflict } from "./plan-errors.ts";
import { getPlanProgress } from "./workout-session.service.js";

/** @type {(parameters: CreatePlanInput, userId: UUID) => Promise<TrainingPlan>} */
const createPlan = createPlanGenerator;

// ======================================================
// BLOQUE 2: CREACIÓN Y CONSULTA DE PLANES
// ======================================================

// Recuperamos únicamente los planes del usuario autenticado.
/** @param {UUID} userId @returns {Promise<TrainingPlan[]>} */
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
// Recuperamos el plan activo del usuario autenticado.
/** @param {UUID} userId @returns {Promise<TrainingPlan | null>} */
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
/** @param {UUID} id @param {UUID} userId @returns {Promise<TrainingPlan>} */
const getPlanById = async (id, userId) => {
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

  if (!plan) throw planNotFound();
  return plan;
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
/** @param {UUID} id @param {PlanStatus} status @param {UUID} userId @returns {Promise<TrainingPlan>} */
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
      throw planNotFound();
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
      throw planNotFound();
    }

    // Comprobamos que la transición de estado esté permitida.
    if (plan.level && status === "completed")
      throw new SportError("PROGRAM_INCOMPLETE", "El programa se completa al finalizar el ciclo 12.");
    if (!allowedTransitions[plan.status].includes(status)) {
      throw new SportError("PLAN_STATUS_CHANGE_NOT_ALLOWED", "Cambio de estado no permitido.");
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
        throw activePlanExists();
      }
    }

    // Actualizamos el estado dentro de la misma transacción.
    if (["completed", "abandoned"].includes(status) &&
        await WorkoutSession.findOne({ where: { plan_id: id, status: "active" }, transaction })) {
      throw new SportError("ACTIVE_SESSION_EXISTS", "Resuelve la ejecución abierta antes de cerrar el plan.");
    }
    await plan.update({ status }, { transaction });

    // Devolvemos el plan actualizado.
    return plan;
  }).catch(rethrowPlanConflict);
};
// ======================================================
// BLOQUE 6: ELIMINACIÓN DE PLANES DE ENTRENAMIENTO
// ======================================================

// Eliminamos un plan del propio usuario y sus registros asociados.
/** @param {UUID} id @param {UUID} userId @returns {Promise<boolean>} */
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
      throw planNotFound();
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
      throw planNotFound();
    }

    // Recuperamos los entrenamientos asociados al plan.
    const workouts = await Workout.findAll({
      where: {
        plan_id: plan.id,
      },
      attributes: ["id"],
      order: [["id", "ASC"]],
      lock: transaction.LOCK.UPDATE,
      transaction,
    });

    // Extraemos los identificadores de los entrenamientos.
    const workoutIds = workouts.map((workout) => workout.id);

    // Comprobamos si el plan contiene entrenamientos.
    if (workoutIds.length > 0) {
      await WorkoutSession.findAll({
        where: { plan_id: plan.id }, attributes: ["id"], order: [["id", "ASC"]],
        lock: transaction.LOCK.UPDATE, transaction,
      });
      // Recuperamos los ejercicios programados.
      const workoutExercises = await WorkoutExercise.findAll({
        where: {
          workout_id: workoutIds,
        },
        attributes: ["id"], order: [["id", "ASC"]],
        lock: transaction.LOCK.UPDATE, transaction,
      });

      // Extraemos los identificadores de los ejercicios programados.
      const workoutExerciseIds = workoutExercises.map(
        (exercise) => exercise.id,
      );

      // Eliminamos comentarios y series antes de sus ejecuciones.
      if (workoutExerciseIds.length > 0) {
        await ExerciseSessionNote.destroy({ where: { workout_exercise_id: workoutExerciseIds }, transaction });
        await ExerciseHistory.destroy({
          where: {
            workout_exercise_id: workoutExerciseIds,
          },
          transaction,
        });
      }

      await WorkoutSession.destroy({ where: { plan_id: plan.id }, transaction });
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
