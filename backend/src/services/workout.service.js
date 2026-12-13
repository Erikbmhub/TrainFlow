// ======================================================
// BLOQUE 1: IMPORTACIONES
// ======================================================

// Importamos los modelos asociados.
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

// Importamos los operadores de consulta de Sequelize.
import { Op } from "sequelize";

// ======================================================
// BLOQUE 2: CONSULTA DE SESIONES DE ENTRENAMIENTO
// ======================================================

// Recuperamos un entrenamiento completo comprobando su propietario.
const getWorkoutById = async (id, userId) => {
  try {
    // Comprobamos que se haya recibido el identificador del propietario.
    if (!userId) {
      throw new Error("El propietario es obligatorio.");
    }
    // Buscamos el entrenamiento por su clave primaria
    // y comprobamos la propiedad del plan asociado.
    const workout = await Workout.findByPk(id, {
      include: [
        {
          // Incluimos el plan y comprobamos su propietario.
          model: TrainingPlan,
          as: "plan",
          where: {
            user_id: userId,
          },
          required: true,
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

// Recuperamos un ejercicio programado perteneciente al usuario.
const getWorkoutExerciseById = async (id, userId, transaction = null) => {
  try {
    // Comprobamos que se haya recibido el identificador del propietario.
    if (!userId) {
      throw new Error("El propietario es obligatorio.");
    }
    // Buscamos el ejercicio asignado mediante su clave primaria.
    const workoutExercise = await WorkoutExercise.findByPk(id, {
      // Utilizamos la transacción recibida cuando existe.
      transaction,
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
          required: true,
          include: [
            {
              // Comprobamos el propietario del plan asociado.
              model: TrainingPlan,
              as: "plan",
              where: {
                user_id: userId,
              },
              required: true,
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
// 4.2. Registramos una serie en un entrenamiento del propio usuario.
const registerSet = async (id, data, userId) => {
  // Comprobamos que se haya recibido el identificador del propietario.
  if (!userId) {
    throw new Error("El propietario es obligatorio.");
  }

  // Ejecutamos el registro deportivo dentro de una transacción.
  return await sequelize.transaction(async (transaction) => {
    // Bloqueamos el usuario para coordinar sus registros simultáneos.
    const user = await User.findByPk(userId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    // Comprobamos que el propietario existe.
    if (!user) {
      throw new Error("Ejercicio programado no encontrado.");
    }

    // Recuperamos el ejercicio programado comprobando su propietario.
    const workoutExercise = await getWorkoutExerciseById(
      id,
      userId,
      transaction,
    );

    // Comprobamos que el ejercicio existe y pertenece al usuario.
    if (!workoutExercise) {
      throw new Error("Ejercicio programado no encontrado.");
    }

    // Bloqueamos el plan para coordinar el registro
    // con los cambios de estado y las eliminaciones.
    const plan = await TrainingPlan.findOne({
      where: {
        id: workoutExercise.workout.plan.id,
        user_id: userId,
      },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    // Comprobamos que el plan sigue existiendo.
    if (!plan) {
      throw new Error("Ejercicio programado no encontrado.");
    }

    // Comprobamos el estado del plan después de obtener el bloqueo.
    if (plan.status !== "active") {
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

    // Buscamos si el usuario ha utilizado el identificador
    // de sesión en otro entrenamiento.
    const conflictingSession = await ExerciseHistory.findOne({
      where: {
        session_uuid: data.session_uuid,
      },
      include: [
        {
          model: WorkoutExercise,
          as: "workoutExercise",
          where: {
            workout_id: {
              [Op.ne]: workoutExercise.workout_id,
            },
          },
          required: true,
          include: [
            {
              model: Workout,
              as: "workout",
              required: true,
              include: [
                {
                  model: TrainingPlan,
                  as: "plan",
                  where: {
                    user_id: userId,
                  },
                  required: true,
                },
              ],
            },
          ],
        },
      ],
      transaction,
    });

    // Impedimos reutilizar el identificador de sesión
    // en otro entrenamiento del mismo usuario.
    if (conflictingSession) {
      throw new Error(
        "El identificador de sesión pertenece a otro entrenamiento.",
      );
    }

    // Creamos el registro de la serie dentro de la transacción.
    const exerciseHistory = await ExerciseHistory.create(
      {
        workout_exercise_id: id,
        session_uuid: data.session_uuid,
        set_number: data.set_number,
        weight_kg: data.weight_kg ?? null,
        reps: data.reps ?? null,
        duration_seconds: data.duration_seconds ?? null,
        distance_meters: data.distance_meters ?? null,
        rpe: data.rpe,
      },
      { transaction },
    );

    // Devolvemos el registro creado.
    // Sequelize confirmará la transacción al finalizar la función.
    return exerciseHistory;
  });
};
// ======================================================
// BLOQUE 5: RECUPERACIÓN DEL HISTORIAL DE EJERCICIOS
// ======================================================

// Recuperamos el historial de un ejercicio programado del propio usuario.
const getExerciseHistory = async (id, userId) => {
  try {
    // Comprobamos que el ejercicio programado pertenece al usuario.
    const workoutExercise = await getWorkoutExerciseById(id, userId);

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

// Recuperamos el historial del ejercicio en todos los planes del usuario.
const getGlobalExerciseHistory = async (exerciseId, userId) => {
  try {
    // Comprobamos que se haya recibido el identificador del propietario.
    if (!userId) {
      throw new Error("El propietario es obligatorio.");
    }
    // Comprobamos que el ejercicio existe en el catálogo.
    const exercise = await Exercise.findByPk(exerciseId);

    if (!exercise) {
      throw new Error("Ejercicio no encontrado.");
    }

    // Recuperamos únicamente el historial del ejercicio
    // en los planes pertenecientes al usuario.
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
          include: [
            {
              model: Workout,
              as: "workout",
              attributes: [],
              required: true,
              include: [
                {
                  // Filtramos los planes por su propietario.
                  model: TrainingPlan,
                  as: "plan",
                  attributes: [],
                  where: {
                    user_id: userId,
                  },
                  required: true,
                },
              ],
            },
          ],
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

// Recuperamos el progreso de un entrenamiento del propio usuario.
const getWorkoutProgress = async (workoutId, userId) => {
  try {
    // 7.1. RECUPERACIÓN DEL ENTRENAMIENTO Y SUS REGISTROS

    // Recuperamos el entrenamiento y comprobamos su propietario.
    const workout = await getWorkoutById(workoutId, userId);

    // Comprobamos que el entrenamiento existe y pertenece al usuario.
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
// BLOQUE 8: ELIMINACIÓN DE REGISTROS DEL HISTORIAL
// ======================================================

// Eliminamos un registro deportivo perteneciente al usuario.
const deleteExerciseHistory = async (id, userId) => {
  // Comprobamos que se haya recibido el identificador del propietario.
  if (!userId) {
    throw new Error("El propietario es obligatorio.");
  }

  // Ejecutamos la eliminación dentro de una transacción.
  return await sequelize.transaction(async (transaction) => {
    // Bloqueamos el usuario para coordinar sus operaciones deportivas.
    const user = await User.findByPk(userId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    // Comprobamos que el propietario existe.
    if (!user) {
      throw new Error("Registro del historial no encontrado.");
    }

    // Buscamos el registro comprobando su propietario
    // mediante las relaciones con el entrenamiento y el plan.
    const exerciseHistory = await ExerciseHistory.findOne({
      where: {
        id,
      },
      include: [
        {
          model: WorkoutExercise,
          as: "workoutExercise",
          required: true,
          include: [
            {
              model: Workout,
              as: "workout",
              required: true,
              include: [
                {
                  model: TrainingPlan,
                  as: "plan",
                  where: {
                    user_id: userId,
                  },
                  required: true,
                },
              ],
            },
          ],
        },
      ],
      transaction,
    });

    // Comprobamos que el registro existe y pertenece al usuario.
    if (!exerciseHistory) {
      throw new Error("Registro del historial no encontrado.");
    }

    // Bloqueamos el plan para coordinar las operaciones de eliminación.
    const plan = await TrainingPlan.findOne({
      where: {
        id: exerciseHistory.workoutExercise.workout.plan.id,
        user_id: userId,
      },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    // Comprobamos que el plan sigue existiendo.
    if (!plan) {
      throw new Error("Registro del historial no encontrado.");
    }

    // Eliminamos únicamente el registro deportivo seleccionado.
    const deletedRecords = await ExerciseHistory.destroy({
      where: {
        id,
      },
      transaction,
    });

    // Comprobamos que se ha eliminado el registro.
    if (deletedRecords !== 1) {
      throw new Error("Registro del historial no encontrado.");
    }

    // Indicamos que la eliminación ha finalizado correctamente.
    // Sequelize confirmará la transacción al terminar esta función.
    return true;
  });
};
// ======================================================
// BLOQUE 9: EXPORTACIONES
// ======================================================

// Exportamos las funciones del servicio de entrenamientos.
export {
  getWorkoutById,
  getWorkoutExerciseById,
  registerSet,
  getExerciseHistory,
  getGlobalExerciseHistory,
  getWorkoutProgress,
  deleteExerciseHistory,
};
