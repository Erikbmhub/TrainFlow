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
        [
          { model: Workout, as: "workouts" },
          "day_number",
          "ASC",
        ],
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
        throw new Error(
          "Ya existe un plan de entrenamiento activo."
        );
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
// BLOQUE 5: EXPORTACIONES
// ======================================================

// Exportamos las funciones de gestión de planes.
export {
  createPlan,
  getPlans,
  getActivePlan,
  getPlanById,
  updatePlanStatus,
};