// ======================================================
// BLOQUE 1: IMPORTACIONES
// ======================================================

import { sendSportError } from "./sport-error-response.ts";
import * as workoutService from "../services/workout.service.js";

// ======================================================
// BLOQUE 2: CONSULTA DE SESIONES DE ENTRENAMIENTO
// ======================================================

// Recuperamos un entrenamiento perteneciente al usuario autenticado.
const getWorkoutById = async (req, res) => {
  try {
    // Recuperamos el identificador del entrenamiento desde la URL.
    const { id } = req.params;

    // Recuperamos el identificador del usuario autenticado.
    const userId = req.user.id;

    // Consultamos el entrenamiento comprobando su propietario.
    const workout = await workoutService.getWorkoutById(id, userId);

    return res.status(200).json(workout);
  } catch (error) {
    return sendSportError(res, error, "getWorkoutById");
  }
};

// ======================================================
// BLOQUE 3: CONSULTA INDIVIDUAL DE EJERCICIOS
// ======================================================

// Recuperamos un ejercicio programado del propio usuario.
const getWorkoutExerciseById = async (req, res) => {
  try {
    // Recuperamos el identificador del ejercicio programado desde la URL.
    const { id } = req.params;

    // Recuperamos el identificador del usuario autenticado.
    const userId = req.user.id;

    // Consultamos el ejercicio programado comprobando su propietario.
    const workoutExercise = await workoutService.getWorkoutExerciseById(
      id,
      userId,
    );

    return res.status(200).json(workoutExercise);
  } catch (error) {
    return sendSportError(res, error, "getWorkoutExerciseById");
  }
};

// ======================================================
// BLOQUE 4: REGISTRO DE SERIES
// ======================================================

// Registramos una serie en un entrenamiento del propio usuario.
const registerSet = async (req, res) => {
  try {
    // Recuperamos el identificador del ejercicio programado desde la URL.
    const { id } = req.params;

    // Recuperamos el identificador del usuario autenticado.
    const userId = req.user.id;

    // Registramos los datos deportivos comprobando la propiedad del ejercicio.
    const result = await workoutService.registerSet(id, req.body, userId);

    // Devolvemos el registro creado correctamente.
    return res.status(201).json({
      message: "Serie registrada correctamente.",
      ...result,
    });
  } catch (error) {
    return sendSportError(res, error, "registerSet");
  }
};

// ======================================================
// BLOQUE 5: RECUPERACIÓN DEL HISTORIAL DE EJERCICIOS
// ======================================================

// Recuperamos el historial de un ejercicio programado del propio usuario.
const getExerciseHistory = async (req, res) => {
  try {
    // Recuperamos el identificador del ejercicio programado desde la URL.
    const { id } = req.params;

    // Recuperamos el identificador del usuario autenticado.
    const userId = req.user.id;

    // Consultamos el historial comprobando la propiedad del ejercicio.
    const exerciseHistory = await workoutService.getExerciseHistory(id, userId);

    // Devolvemos los registros personales del ejercicio programado.
    return res.status(200).json(exerciseHistory);
  } catch (error) {
    return sendSportError(res, error, "getExerciseHistory");
  }
};

// ======================================================
// BLOQUE 6: HISTORIAL GLOBAL DEL EJERCICIO
// ======================================================

// Recuperamos el historial del ejercicio en todos los planes del usuario.
const getGlobalExerciseHistory = async (req, res) => {
  try {
    // Recuperamos el identificador del ejercicio del catálogo desde la URL.
    const { id } = req.params;

    // Recuperamos el identificador del usuario autenticado.
    const userId = req.user.id;

    // Consultamos el historial personal del ejercicio
    // en todos los planes pertenecientes al usuario.
    const exerciseHistory = await workoutService.getGlobalExerciseHistory(
      id,
      userId,
    );

    // Devolvemos los registros personales del ejercicio.
    return res.status(200).json(exerciseHistory);
  } catch (error) {
    return sendSportError(res, error, "getGlobalExerciseHistory");
  }
};

// ======================================================
// BLOQUE 7: RECUPERACIÓN DEL PROGRESO DEL ENTRENAMIENTO
// ======================================================

// Recuperamos el progreso persistido de un entrenamiento del propio usuario.
const getWorkoutProgress = async (req, res) => {
  try {
    // Recuperamos el identificador del entrenamiento desde la URL.
    const { id } = req.params;

    // Recuperamos el identificador del usuario autenticado.
    const userId = req.user.id;

    // Consultamos el progreso comprobando la propiedad del entrenamiento.
    const progress = await workoutService.getWorkoutProgress(id, userId);

    // Devolvemos el progreso personal del entrenamiento.
    return res.status(200).json(progress);
  } catch (error) {
    return sendSportError(res, error, "getWorkoutProgress");
  }
};
// ======================================================
// BLOQUE 8: CORRECCIÓN DE REGISTROS DEL HISTORIAL
// ======================================================

const changeHistory = (edit) => async (req, res) => {
  try {
    const { id } = req.params;
    const { expectedVersion } = req.query;
    if (edit) {
      const result = await workoutService.updateExerciseHistory(id, req.user.id, expectedVersion, req.body);
      return res.status(200).json({ message: "Serie actualizada.", ...result });
    }
    await workoutService.deleteExerciseHistory(id, req.user.id, expectedVersion);
    return res.status(204).send();
  } catch (error) {
    return sendSportError(res, error, "changeHistory");
  }
};
// ======================================================
// BLOQUE 9: EXPORTACIONES
// ======================================================

const updateExerciseHistory = changeHistory(true);
const deleteExerciseHistory = changeHistory(false);

export {
  getWorkoutById,
  getWorkoutExerciseById,
  registerSet,
  getExerciseHistory,
  getGlobalExerciseHistory,
  getWorkoutProgress,
  deleteExerciseHistory,
  updateExerciseHistory,
};
