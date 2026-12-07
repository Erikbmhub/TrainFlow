// ======================================================
// BLOQUE 1: IMPORTACIONES
// ======================================================

// Importamos las funciones del servicio de entrenamientos.
import * as workoutService from "../services/workout.service.js";

// ======================================================
// BLOQUE 2: CONSULTA DE SESIONES DE ENTRENAMIENTO
// ======================================================

// Recuperamos un entrenamiento mediante su identificador.
const getWorkoutById = async (req, res) => {
  try {
    // Recuperamos el identificador de la petición.
    const { id } = req.params;

    // Consultamos el entrenamiento mediante el servicio.
    const workout = await workoutService.getWorkoutById(id);

    // Comprobamos que el entrenamiento existe.
    if (!workout) {
      return res.status(404).json({
        message: "Entrenamiento no encontrado.",
      });
    }

    // Devolvemos el entrenamiento completo.
    return res.status(200).json(workout);
  } catch (error) {
    // Gestionamos los errores inesperados.
    console.error(error);

    return res.status(500).json({
      message: "Error al recuperar el entrenamiento.",
    });
  }
};
// ======================================================
// BLOQUE 3: CONSULTA INDIVIDUAL DE EJERCICIOS
// ======================================================

// Recuperamos un ejercicio programado mediante su identificador.
const getWorkoutExerciseById = async (req, res) => {
  try {
    // Recuperamos el identificador de la petición.
    const { id } = req.params;

    // Consultamos el ejercicio mediante el servicio.
    const workoutExercise = await workoutService.getWorkoutExerciseById(id);

    // Comprobamos que el ejercicio programado existe.
    if (!workoutExercise) {
      return res.status(404).json({
        message: "Ejercicio programado no encontrado.",
      });
    }

    // Devolvemos la información del ejercicio.
    return res.status(200).json(workoutExercise);
  } catch (error) {
    // Gestionamos los errores inesperados.
    console.error(error);

    return res.status(500).json({
      message: "Error al recuperar el ejercicio programado.",
    });
  }
};
// ======================================================
// BLOQUE 4: REGISTRO DE SERIES
// ======================================================

// Registramos una serie realizada por el usuario.
const registerSet = async (req, res) => {
  try {
    // Recuperamos el identificador del ejercicio programado.
    const { id } = req.params;

    // Registramos la serie mediante el servicio.
    const exerciseHistory = await workoutService.registerSet(id, req.body);

    // Devolvemos el registro creado correctamente.
    return res.status(201).json({
      message: "Serie registrada correctamente.",
      exerciseHistory,
    });
  } catch (error) {
    // Gestionamos los ejercicios que no existen.
    if (error.message === "Ejercicio programado no encontrado.") {
      return res.status(404).json({
        message: error.message,
      });
    }

    // Gestionamos los registros duplicados.
    if (error.name === "SequelizeUniqueConstraintError") {
      return res.status(409).json({
        message: "Esta serie ya está registrada.",
      });
    }

    // Gestionamos los conflictos con el estado del entrenamiento.
    if (
      error.message === "El plan de entrenamiento no está activo." ||
      error.message ===
        "El identificador de sesión pertenece a otro entrenamiento."
    ) {
      return res.status(409).json({
        message: error.message,
      });
    }

    // Gestionamos los errores de validación deportiva.
    if (
      error.message === "Tipo de registro no válido." ||
      error.message === "Se ha superado el número de series programadas." ||
      error.message.startsWith("El campo ")
    ) {
      return res.status(400).json({
        message: error.message,
      });
    }

    // Gestionamos los errores inesperados.
    console.error(error);

    return res.status(500).json({
      message: "Error al registrar la serie.",
    });
  }
};
// ======================================================
// BLOQUE 5: RECUPERACIÓN DEL HISTORIAL DE EJERCICIOS
// ======================================================

// Recuperamos el historial de un ejercicio programado.
const getExerciseHistory = async (req, res) => {
  try {
    // Recuperamos el identificador de la petición.
    const { id } = req.params;

    // Consultamos el historial mediante el servicio.
    const exerciseHistory = await workoutService.getExerciseHistory(id);

    // Devolvemos los registros del ejercicio.
    return res.status(200).json(exerciseHistory);
  } catch (error) {
    // Gestionamos los ejercicios que no existen.
    if (error.message === "Ejercicio programado no encontrado.") {
      return res.status(404).json({
        message: error.message,
      });
    }

    // Gestionamos los errores inesperados.
    console.error(error);

    return res.status(500).json({
      message: "Error al recuperar el historial del ejercicio.",
    });
  }
};
// ======================================================
// BLOQUE 6: HISTORIAL GLOBAL DEL EJERCICIO
// ======================================================

// Recuperamos el rendimiento del ejercicio en todos los planes.
const getGlobalExerciseHistory = async (req, res) => {
  try {
    // Recuperamos el identificador original del ejercicio.
    const { id } = req.params;

    // Consultamos el historial global mediante el servicio.
    const exerciseHistory = await workoutService.getGlobalExerciseHistory(id);

    // Devolvemos los registros del ejercicio.
    return res.status(200).json(exerciseHistory);
  } catch (error) {
    // Gestionamos los ejercicios que no existen.
    if (error.message === "Ejercicio no encontrado.") {
      return res.status(404).json({
        message: error.message,
      });
    }

    // Gestionamos los errores inesperados.
    console.error(error);

    return res.status(500).json({
      message: "Error al recuperar el historial global del ejercicio.",
    });
  }
};
// ======================================================
// BLOQUE 7: RECUPERACIÓN DEL PROGRESO DEL ENTRENAMIENTO
// ======================================================

// Recuperamos el progreso persistido del entrenamiento.
const getWorkoutProgress = async (req, res) => {
  try {
    // Recuperamos el identificador de la petición.
    const { id } = req.params;

    // Consultamos el progreso mediante el servicio.
    const progress = await workoutService.getWorkoutProgress(id);

    // Devolvemos el progreso del entrenamiento.
    return res.status(200).json(progress);
  } catch (error) {
    // Gestionamos los entrenamientos que no existen.
    if (error.message === "Entrenamiento no encontrado.") {
      return res.status(404).json({
        message: error.message,
      });
    }

    // Gestionamos los errores inesperados.
    console.error(error);

    return res.status(500).json({
      message: "Error al recuperar el progreso del entrenamiento.",
    });
  }
};
// ======================================================
// BLOQUE 8: EXPORTACIONES
// ======================================================

// Exportamos las funciones del controlador de entrenamientos.
export {
  getWorkoutById,
  getWorkoutExerciseById,
  registerSet,
  getExerciseHistory,
  getGlobalExerciseHistory,
  getWorkoutProgress,
};
