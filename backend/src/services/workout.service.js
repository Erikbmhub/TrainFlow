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
// BLOQUE 6: HISTORIAL GLOBAL DEL EJERCICIO
// ======================================================

// Recuperamos el rendimiento del ejercicio en todos los planes.
const getGlobalExerciseHistory = async (exerciseId) => {
  try {
    // Comprobamos que el ejercicio existe en el catálogo.
    const exercise = await Exercise.findByPk(exerciseId);

    if (!exercise) {
      throw new Error("Ejercicio no encontrado.");
    }

    // Recuperamos el historial del ejercicio en todos los planes.
    const history = await ExerciseHistory.findAll({
      include: [
        {
          model: WorkoutExercise,
          as: "workoutExercise",
          attributes: [],
          where: {
            exercise_id: exerciseId,
          },
          required: true,
        },
      ],

      // Ordenamos los registros del más reciente al más antiguo.
      order: [
        ["performed_at", "DESC"],
        ["set_number", "ASC"],
      ],
    });

    // Devolvemos el historial deportivo.
    return history;
  } catch (error) {
    throw error;
  }
};
// ======================================================
// BLOQUE 7: RECUPERACIÓN DEL PROGRESO DEL ENTRENAMIENTO
// ======================================================

// Recuperamos el progreso del entrenamiento.
const getWorkoutProgress = async (workoutId) => {
  try {
    // 7.1. RECUPERACIÓN DEL ENTRENAMIENTO Y SUS REGISTROS

    // Recuperamos el entrenamiento y sus ejercicios.
    const workout = await getWorkoutById(workoutId);

    // Comprobamos que el entrenamiento existe.
    if (!workout) {
      throw new Error("Entrenamiento no encontrado.");
    }

    // Recuperamos las series registradas del entrenamiento.
    const history = await ExerciseHistory.findAll({
      include: [
        {
          model: WorkoutExercise,
          as: "workoutExercise",
          attributes: [],
          where: {
            workout_id: workoutId,
          },
          required: true,
        },
      ],

      // Ordenamos los registros del más reciente al más antiguo.
      order: [
        ["performed_at", "DESC"],
        ["set_number", "ASC"],
      ],
    });

    // 7.2. AGRUPACIÓN DE LOS REGISTROS POR SESIÓN

    // Creamos un objeto vacío para almacenar las sesiones.
    const sessions = {};

    // Recorremos todos los registros recuperados.
    for (const record of history) {
      // Recuperamos el identificador de la sesión.
      const sessionUuid = record.session_uuid;

      // Creamos un array si la sesión todavía no existe.
      if (!sessions[sessionUuid]) {
        sessions[sessionUuid] = [];
      }

      // Añadimos el registro a su sesión correspondiente.
      sessions[sessionUuid].push(record);
    }

    // 7.3. CÁLCULO DEL PROGRESO DE CADA SESIÓN

    // Obtenemos los ejercicios programados.
    const workoutExercises = workout.workoutExercises;

    // Obtenemos el número total de ejercicios.
    const totalExercises = workoutExercises.length;

    // Almacenamos el progreso de cada sesión.
    const sessionProgress = [];

    // Recorremos las sesiones agrupadas.
    for (const [sessionUuid, registeredSets] of Object.entries(sessions)) {
      // Almacenamos los ejercicios completados de esta sesión.
      const completedExercises = [];

      // Recorremos los ejercicios programados.
      for (const workoutExercise of workoutExercises) {
        // Filtramos las series realizadas de este ejercicio.
        const exerciseSets = registeredSets.filter(
          (record) => record.workout_exercise_id === workoutExercise.id,
        );

        // Recuperamos los números de las series registradas.
        const registeredNumbers = exerciseSets.map(
          (record) => record.set_number,
        );

        // Generamos los números de las series programadas.
        const requiredNumbers = Array.from(
          { length: workoutExercise.sets },
          (_, index) => index + 1,
        );

        // Comprobamos que todas las series están registradas.
        const isExerciseCompleted = requiredNumbers.every((setNumber) =>
          registeredNumbers.includes(setNumber),
        );

        // Añadimos el ejercicio si está completado.
        if (isExerciseCompleted) {
          completedExercises.push(workoutExercise.id);
        }
      }

      // Calculamos el porcentaje de ejercicios completados.
      const progress =
        totalExercises > 0
          ? Math.round((completedExercises.length / totalExercises) * 100)
          : 0;

      // Comprobamos si la sesión está completada.
      const isCompleted =
        totalExercises > 0 && completedExercises.length === totalExercises;

      // Recuperamos las fechas de inicio y último registro.
      const startedAt = registeredSets[registeredSets.length - 1].performed_at;

      const lastPerformedAt = registeredSets[0].performed_at;

      // Almacenamos el progreso completo de la sesión.
      sessionProgress.push({
        sessionUuid,
        registeredSets,
        completedExercises,
        totalExercises,
        progress,
        isCompleted,
        startedAt,
        lastPerformedAt,
      });
    }

    // 7.4. IDENTIFICACIÓN DE LA SESIÓN ACTUAL

    // Recuperamos la sesión más reciente.
    const latestSession = sessionProgress[0] ?? null;

    // Comprobamos si existe una sesión pendiente de continuar.
    const activeSession =
      latestSession && !latestSession.isCompleted ? latestSession : null;

    // 7.5. CONSTRUCCIÓN DE LA RESPUESTA DEL PROGRESO

    return {
      workoutId,
      totalExercises,
      latestSession,
      activeSession,
      sessions: sessionProgress,
    };
  } catch (error) {
    throw error;
  }
};
// ======================================================
// BLOQUE 8: EXPORTACIONES
// ======================================================

// Exportamos las funciones del servicio de entrenamientos.
export {
  getWorkoutById,
  getWorkoutExerciseById,
  registerSet,
  getExerciseHistory,
  getGlobalExerciseHistory,
  getWorkoutProgress,
};
