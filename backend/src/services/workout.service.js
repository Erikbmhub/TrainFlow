/** @typedef {import("../types/sport.types.ts").UUID} UUID */
/** @typedef {import("../types/sport.types.ts").SetInput} SetInput */
/** @typedef {import("../types/sport.types.ts").HistoryPatchInput} HistoryPatchInput */
/** @typedef {import("../types/sport.types.ts").ExerciseHistory} ExerciseHistory */
/** @typedef {import("../types/sport.types.ts").WorkoutProgress} WorkoutProgress */
/** @typedef {import("../types/sport.types.ts").RegisterSetResult} RegisterSetResult */
/** @typedef {import("../types/sport.types.ts").HistoryUpdateResult} HistoryUpdateResult */

// ======================================================
// BLOQUE 1: IMPORTACIONES
// ======================================================

// Importamos los modelos asociados.
import {
  User,
  WorkoutSession,
  TrainingPlan,
  Workout,
  WorkoutExercise,
  Exercise,
  ExerciseHistory,
} from "../models/associations.js";

// Importamos la conexión para gestionar las transacciones.
import { sequelize } from "../config/database.js";

import { UniqueConstraintError } from "sequelize";
import { SportError } from "../errors/sport-error.ts";
import { validateSetNumber } from "./workout-session.domain.ts";

import {
  publicSet,
  getWorkoutProgress,
  requireActive,
  summary,
} from "./workout-session.service.js";

const workoutExerciseNotFound = () =>
  new SportError("WORKOUT_EXERCISE_NOT_FOUND", "Ejercicio programado no encontrado.");
const historyNotFound = () =>
  new SportError("EXERCISE_HISTORY_NOT_FOUND", "Registro del historial no encontrado.");

async function lockExecution(plan, workoutId, where, transaction) {
  requireActive(plan);

  const options = {
    transaction,
    lock: transaction.LOCK.UPDATE,
  };

  const workout = await Workout.findOne({
    where: {
      id: workoutId,
      plan_id: plan.id,
    },
    ...options,
  });

  if (!workout)
    throw new SportError("NOT_FOUND", "Entrenamiento no encontrado.");

  const row = await WorkoutSession.findOne({
    where: {
      ...where,
      user_id: plan.user_id,
    },
    ...options,
  });

  if (!row) throw new SportError("NOT_FOUND", "Ejecución no encontrada.");

  if (row.workout_id !== workout.id)
    throw new SportError(
      "SESSION_UUID_CONFLICT",
      "El identificador de sesión pertenece a otro entrenamiento.",
    );

  return row;
}

const bump = (row, transaction) =>
  row.update({ version: String(BigInt(row.version) + 1n) }, { transaction });

// ======================================================
// BLOQUE 2: CONSULTA DE SESIONES DE ENTRENAMIENTO
// ======================================================

// Recuperamos un entrenamiento completo comprobando su propietario.
/** @param {UUID} id @param {UUID} userId */
const getWorkoutById = async (id, userId) => {
  // Comprobamos que se haya recibido el identificador del propietario.
  if (!userId) {
    throw new Error("El propietario es obligatorio.");
  }

  // Buscamos el entrenamiento por su clave primaria
  // y comprobamos la propiedad del plan asociado.
  const workout = await Workout.findByPk(id, {
    include: [
      {
        model: TrainingPlan,
        as: "plan",
        where: {
          user_id: userId,
        },
        required: true,
      },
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

    // Ordenamos los ejercicios según su orden de ejecución.
    order: [
      [
        { model: WorkoutExercise, as: "workoutExercises" },
        "exercise_order",
        "ASC",
      ],
    ],
  });

  if (!workout) throw new SportError("WORKOUT_NOT_FOUND", "Entrenamiento no encontrado.");
  return workout;
};

// ======================================================
// BLOQUE 3: CONSULTA INDIVIDUAL DE EJERCICIOS
// ======================================================

// Recuperamos un ejercicio programado perteneciente al usuario.
/** @param {UUID} id @param {UUID} userId */
const getWorkoutExerciseById = async (id, userId, transaction = null) => {
  // Comprobamos que se haya recibido el identificador del propietario.
  if (!userId) {
    throw new Error("El propietario es obligatorio.");
  }

  // Buscamos el ejercicio asignado mediante su clave primaria.
  const workoutExercise = await WorkoutExercise.findByPk(id, {
    transaction,
    include: [
      {
        model: Exercise,
        as: "exercise",
      },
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
  });

  if (!workoutExercise) throw workoutExerciseNotFound();
  return workoutExercise;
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

function validateMetrics(trackingType, data) {
  const requiredFields = trackingFields[trackingType];

  // Comprobamos que el tipo de registro es compatible.
  if (!requiredFields) {
    throw new SportError("INVALID_METRICS", "Tipo de registro no válido.");
  }

  // Comprobamos que están presentes los campos necesarios.
  for (const field of requiredFields) {
    if (data[field] === undefined || data[field] === null) {
      throw new SportError("INVALID_METRICS", `El campo ${field} es obligatorio.`);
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
      throw new SportError(
        "INVALID_METRICS",
        `El campo ${field} no es compatible con este ejercicio.`,
      );
    }
  }
}

// 4.2. Registramos una serie en un entrenamiento del propio usuario.
/** @param {UUID} id @param {SetInput} data @param {UUID} userId @returns {Promise<RegisterSetResult>} */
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
      throw workoutExerciseNotFound();
    }

    // Recuperamos el ejercicio programado comprobando su propietario.
    const workoutExercise = await getWorkoutExerciseById(
      id,
      userId,
      transaction,
    );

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
      throw workoutExerciseNotFound();
    }

    // Recuperamos y bloqueamos la ejecución deportiva.
    const execution = await lockExecution(
      plan,
      workoutExercise.workout.id,
      { session_uuid: data.session_uuid },
      transaction,
    );

    // Impedimos registrar series en ejecuciones cerradas.
    if (execution.status !== "active")
      throw new SportError("SESSION_CLOSED", "Ejecución cerrada.");

    // Bloqueamos el ejercicio programado.
    const locked = await WorkoutExercise.findOne({
      where: {
        id,
        workout_id: execution.workout_id,
      },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!locked) throw workoutExerciseNotFound();

    validateMetrics(workoutExercise.exercise.tracking_type, data);

    // ==================================================
    // VALIDACIÓN DE SERIES ADICIONALES — TF-023
    // ==================================================

    // Desde la segunda posición comprobamos los huecos bajo el bloqueo de la ejecución.
    if (data.set_number > 1) {
      const registeredSets = await ExerciseHistory.findAll({
        attributes: ["set_number"],
        where: {
          workout_session_id: execution.id,
          workout_exercise_id: id,
        },
        transaction,
      });

      // Aplicamos las reglas de dominio:
      // - Completar las series planificadas.
      // - Respetar el máximo de series adicionales.
      // - Evitar saltos en la numeración.
      validateSetNumber(
        locked.schedule?.[execution.cycle_number-1]?.sets ?? locked.sets,
        data.set_number,
        registeredSets.map((record) => record.set_number),
      );
    }

    // La serie y la versión se confirman en la misma transacción.
    const exerciseHistory = await ExerciseHistory.create(
      {
        workout_exercise_id: id,
        workout_id: execution.workout_id,
        workout_session_id: execution.id,
        set_number: data.set_number,
        weight_kg: data.weight_kg ?? null,
        reps: data.reps ?? null,
        duration_seconds: data.duration_seconds ?? null,
        distance_meters: data.distance_meters ?? null,
        rpe: data.rpe,
      },
      { transaction },
    );

    // Actualizamos la versión de la ejecución.
    await bump(execution, transaction);

    // Devolvemos el registro creado y el progreso actualizado.
    // Sequelize confirmará la transacción al finalizar la función.
    return {
      exerciseHistory: publicSet(exerciseHistory, execution.session_uuid),
      session: await summary(
        execution,
        workoutExercise.workout,
        plan,
        transaction,
      ),
    };
  }).catch(error => {
    // Clasificar el duplicado solo después del rechazo de la transacción.
    if (error instanceof UniqueConstraintError && error.parent?.constraint === "eh_session_slot_uq") {
      throw new SportError("SET_ALREADY_EXISTS", "Esta serie ya está registrada.");
    }
    throw error;
  });
};

// ======================================================
// BLOQUE 5: RECUPERACIÓN DEL HISTORIAL DE EJERCICIOS
// ======================================================

// Recuperamos el historial de un ejercicio programado del propio usuario.
/** @param {UUID} id @param {UUID} userId @returns {Promise<ExerciseHistory[]>} */
const getExerciseHistory = async (id, userId) => {
  // Comprobamos que el ejercicio programado pertenece al usuario.
  await getWorkoutExerciseById(id, userId);

  // Recuperamos los registros del ejercicio.
  const exerciseHistory = await ExerciseHistory.findAll({
    include: [
      {
        association: "execution",
        attributes: ["session_uuid"],
      },
    ],
    where: {
      workout_exercise_id: id,
    },
    order: [
      ["performed_at", "DESC"],
      ["set_number", "ASC"],
    ],
  });

  // Devolvemos el historial del ejercicio.
  return exerciseHistory.map((row) => publicSet(row));
};

// ======================================================
// BLOQUE 6: HISTORIAL GLOBAL DEL EJERCICIO
// ======================================================

// Recuperamos el historial del ejercicio en todos los planes del usuario.
/** @param {UUID} exerciseId @param {UUID} userId @returns {Promise<ExerciseHistory[]>} */
const getGlobalExerciseHistory = async (exerciseId, userId) => {
  // Comprobamos que se haya recibido el identificador del propietario.
  if (!userId) {
    throw new Error("El propietario es obligatorio.");
  }

  // Comprobamos que el ejercicio existe en el catálogo.
  const exercise = await Exercise.findByPk(exerciseId);

  if (!exercise) {
    throw new SportError("EXERCISE_NOT_FOUND", "Ejercicio no encontrado.");
  }

  // Recuperamos únicamente el historial del ejercicio
  // en los planes pertenecientes al usuario.
  const history = await ExerciseHistory.findAll({
    include: [
      {
        association: "execution",
        attributes: ["session_uuid"],
      },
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
  return history.map((row) => publicSet(row));
};

// ======================================================
// BLOQUE 8: CORRECCIÓN DE REGISTROS DEL HISTORIAL
// ======================================================

// PATCH y DELETE comparten la comprobación de propiedad y el orden de bloqueos.
/** @param {UUID} id @param {UUID} userId @param {string | undefined} expectedVersion @param {HistoryPatchInput | null} patch @returns {Promise<HistoryUpdateResult | undefined>} */
const changeRecord = async (id, userId, expectedVersion, patch) => {
  // Comprobamos que se haya recibido el identificador del propietario.
  if (!userId) {
    throw new Error("El propietario es obligatorio.");
  }

  // Ejecutamos la corrección dentro de una transacción.
  return await sequelize.transaction(async (transaction) => {
    // Bloqueamos el usuario para coordinar sus operaciones deportivas.
    const user = await User.findByPk(userId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    // Comprobamos que el propietario existe.
    if (!user) {
      throw historyNotFound();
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
      throw historyNotFound();
    }

    // Bloqueamos el plan para coordinar las correcciones.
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
      throw historyNotFound();
    }

    // Bloqueamos la ejecución deportiva.
    const execution = await lockExecution(
      plan,
      exerciseHistory.workout_id,
      { id: exerciseHistory.workout_session_id },
      transaction,
    );

    if (patch && execution.status !== "active")
      throw new SportError("SESSION_CLOSED", "Ejecución cerrada.");
    if (expectedVersion !== undefined && String(execution.version) !== expectedVersion)
      throw new SportError("SESSION_VERSION_CONFLICT", "El entrenamiento ha cambiado. Revisa la serie.");

    const options = { transaction, lock: transaction.LOCK.UPDATE };
    const exercise = await WorkoutExercise.findByPk(exerciseHistory.workout_exercise_id, options);
    const record = await ExerciseHistory.findOne({
      where: { id, workout_session_id: execution.id, workout_exercise_id: exercise.id },
      ...options,
    });
    if (!record) throw historyNotFound();

    if (!patch) {
      // El borrado histórico previo conserva la decisión terminal y el avance.
      await record.destroy({ transaction });
      await bump(execution, transaction);
      return;
    }

    const { tracking_type } = await exercise.getExercise({ transaction });
    const allowed = [...(trackingFields[tracking_type] ?? []), "rpe"];
    if (Object.keys(patch).some(key => !allowed.includes(key)))
      throw new SportError("INVALID_METRICS", "Campo incompatible con este ejercicio.");
    validateMetrics(tracking_type, { ...record.toJSON(), ...patch });
    if (Object.entries(patch).some(([field, value]) => Number(record.get(field)) !== value)) {
      await record.update(patch, { transaction, fields: allowed });
      await bump(execution, transaction);
    }
    return {
      exerciseHistory: publicSet(record, execution.session_uuid),
      session: await summary(execution, exerciseHistory.workoutExercise.workout, plan, transaction),
    };
  });
};

/** @param {UUID} id @param {UUID} userId @param {string | undefined} version @param {HistoryPatchInput} patch @returns {Promise<HistoryUpdateResult>} */
const updateExerciseHistory = (id, userId, version, patch) =>
  changeRecord(id, userId, version, patch);
/** @param {UUID} id @param {UUID} userId @param {string | undefined} version @returns {Promise<void>} */
const deleteExerciseHistory = (id, userId, version) =>
  changeRecord(id, userId, version, null);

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
  updateExerciseHistory,
  deleteExerciseHistory,
};
