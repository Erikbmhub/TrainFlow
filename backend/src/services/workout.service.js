// ======================================================
// BLOQUE 1: IMPORTACIONES
// ======================================================

// Importamos los modelos de Sequelize.
import {
  TrainingPlan,
  Workout,
  WorkoutExercise,
  Exercise,
  ExerciseHistory,
} from "../models/associations.js";

// ======================================================
// BLOQUE 2: CONSULTA DE SESIONES DE ENTRENAMIENTO
// ======================================================

// Recuperamos una sesión completa mediante su identificador.
const getWorkoutById = async (id) => {
  try {
    // Buscamos la sesión mediante su clave primaria.
    const workout = await Workout.findByPk(id, {
      include: [
        {
          // Incluimos la información del plan asociado.
          model: TrainingPlan,
          as: "plan",
        },
        {
          // Incluimos los ejercicios asignados a la sesión.
          model: WorkoutExercise,
          as: "workoutExercises",
          include: [
            {
              // Incluimos la información del catálogo.
              model: Exercise,
              as: "exercise",
            },
          ],
        },
      ],

      // Ordenamos los ejercicios según su orden de ejecución.
      order: [
        [
          { model: WorkoutExercise, as: "workoutExercises" },
          "exercise_order",
          "ASC",
        ],
      ],
    });

    // Devolvemos la sesión o null si no existe.
    return workout;
  } catch (error) {
    throw error;
  }
};
// ======================================================
// BLOQUE 3: CONSULTA INDIVIDUAL DE EJERCICIOS
// ======================================================

// Recuperamos un ejercicio asignado a una sesión.
const getWorkoutExerciseById = async (id) => {
  try {
    // Buscamos el ejercicio asignado mediante su clave primaria.
    const workoutExercise = await WorkoutExercise.findByPk(id, {
      include: [
        {
          // Incluimos la información del catálogo.
          model: Exercise,
          as: "exercise",
        },
        {
          // Incluimos la sesión a la que pertenece.
          model: Workout,
          as: "workout",
          include: [
            {
              // Incluimos el plan asociado a la sesión.
              model: TrainingPlan,
              as: "plan",
            },
          ],
        },
      ],
    });

    // Devolvemos el ejercicio asignado o null si no existe.
    return workoutExercise;
  } catch (error) {
    throw error;
  }
};
// ======================================================
// BLOQUE 4: REGISTRO DE SERIES
// ======================================================

// 4.1. Definimos los campos necesarios según el tipo de registro.
const trackingFields = {
  weight_reps: ["weight_kg", "reps"],
  reps: ["reps"],
  time: ["duration_seconds"],
  distance: ["distance_meters"],
  distance_time: ["distance_meters", "duration_seconds"],
  weight_distance: ["weight_kg", "distance_meters"],
  weight_time: ["weight_kg", "duration_seconds"],
  weight_distance_time: ["weight_kg", "distance_meters", "duration_seconds"],
};
// 4.2. Registramos una serie realizada por el usuario.
const registerSet = async (id, data) => {
  try {
    // Recuperamos el ejercicio programado.
    const workoutExercise = await getWorkoutExerciseById(id);

    // Comprobamos que el ejercicio existe.
    if (!workoutExercise) {
      throw new Error("Ejercicio programado no encontrado.");
    }

    // Comprobamos que el plan está activo.
    if (workoutExercise.workout.plan.status !== "active") {
      throw new Error("El plan de entrenamiento no está activo.");
    }

    // Recuperamos el tipo de registro del ejercicio.
    const trackingType = workoutExercise.exercise.tracking_type;

    // Obtenemos los campos necesarios.
    const requiredFields = trackingFields[trackingType];

    // Comprobamos que el tipo de registro es compatible.
    if (!requiredFields) {
      throw new Error("Tipo de registro no válido.");
    }

    // Comprobamos que están presentes los campos necesarios.
    for (const field of requiredFields) {
      if (data[field] === undefined || data[field] === null) {
        throw new Error(`El campo ${field} es obligatorio.`);
      }
    }
    // Definimos todos los campos de registro deportivo.
    const availableFields = [
      "weight_kg",
      "reps",
      "duration_seconds",
      "distance_meters",
    ];

    // Comprobamos que no se envían campos incompatibles.
    for (const field of availableFields) {
      if (
        !requiredFields.includes(field) &&
        data[field] !== undefined &&
        data[field] !== null
      ) {
        throw new Error(
          `El campo ${field} no es compatible con este ejercicio.`,
        );
      }
    }
    // Comprobamos que no se supera el número de series programadas.
    if (data.set_number > workoutExercise.sets) {
      throw new Error("Se ha superado el número de series programadas.");
    }
    // Buscamos si ya existen registros de esta ejecución.
    const existingSession = await ExerciseHistory.findOne({
      where: {
        session_uuid: data.session_uuid,
      },
      include: [
        {
          model: WorkoutExercise,
          as: "workoutExercise",
        },
      ],
    });

    // Comprobamos que la ejecución pertenece al mismo entrenamiento.
    if (
      existingSession &&
      existingSession.workoutExercise.workout_id !== workoutExercise.workout_id
    ) {
      throw new Error(
        "El identificador de sesión pertenece a otro entrenamiento.",
      );
    }
    // Creamos el registro de la serie.
    const exerciseHistory = await ExerciseHistory.create({
      workout_exercise_id: id,
      session_uuid: data.session_uuid,
      set_number: data.set_number,
      weight_kg: data.weight_kg ?? null,
      reps: data.reps ?? null,
      duration_seconds: data.duration_seconds ?? null,
      distance_meters: data.distance_meters ?? null,
      rpe: data.rpe,
    });

    // Devolvemos el registro creado.
    return exerciseHistory;
  } catch (error) {
    throw error;
  }
};
// ======================================================
// BLOQUE 5: RECUPERACIÓN DEL HISTORIAL DE EJERCICIOS
// ======================================================

// Recuperamos el historial de un ejercicio programado.
const getExerciseHistory = async (id) => {
  try {
    // Comprobamos que el ejercicio programado existe.
    const workoutExercise = await getWorkoutExerciseById(id);

    if (!workoutExercise) {
      throw new Error("Ejercicio programado no encontrado.");
    }

    // Recuperamos los registros del ejercicio.
    const exerciseHistory = await ExerciseHistory.findAll({
      where: {
        workout_exercise_id: id,
      },
      order: [
        ["performed_at", "DESC"],
        ["set_number", "ASC"],
      ],
    });

    // Devolvemos el historial del ejercicio.
    return exerciseHistory;
  } catch (error) {
    throw error;
  }
};
// ======================================================
// BLOQUE 6: EXPORTACIONES
// ======================================================

// Exportamos las funciones del servicio de entrenamientos.
export {
  getWorkoutById,
  getWorkoutExerciseById,
  registerSet,
  getExerciseHistory,
};
