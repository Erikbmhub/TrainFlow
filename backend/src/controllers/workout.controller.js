// ======================================================
// BLOQUE 1: IMPORTACIONES
// ======================================================

// Importamos las funciones del servicio de entrenamientos.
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

    // Comprobamos que el entrenamiento existe y pertenece al usuario.
    if (!workout) {
      return res.status(404).json({
        message: "Entrenamiento no encontrado.",
      });
    }

    // Devolvemos el entrenamiento completo.
    return res.status(200).json(workout);
  } catch (error) {
    // Registramos los errores inesperados.
    console.error("Error inesperado al recuperar el entrenamiento.");

    // Devolvemos un error interno del servidor.
    return res.status(500).json({
      message: "Error al recuperar el entrenamiento.",
    });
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

    // Comprobamos que el ejercicio programado existe y pertenece al usuario.
    if (!workoutExercise) {
      return res.status(404).json({
        message: "Ejercicio programado no encontrado.",
      });
    }

    // Devolvemos la información del ejercicio programado.
    return res.status(200).json(workoutExercise);
  } catch (error) {
    // Registramos los errores inesperados.
    console.error("Error inesperado al recuperar el ejercicio programado.");

    // Devolvemos un error interno del servidor.
    return res.status(500).json({
      message: "Error al recuperar el ejercicio programado.",
    });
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
    const exerciseHistory = await workoutService.registerSet(
      id,
      req.body,
      userId,
    );

    // Devolvemos el registro creado correctamente.
    return res.status(201).json({
      message: "Serie registrada correctamente.",
      exerciseHistory,
    });
  } catch (error) {
    // Gestionamos los ejercicios inexistentes o que no pertenecen al usuario.
    if (error.message === "Ejercicio programado no encontrado.") {
      return res.status(404).json({
        message: error.message,
      });
    }

    // Gestionamos los conflictos por registrar una serie duplicada.
    if (
      error.name === "SequelizeUniqueConstraintError" &&
      error.parent?.constraint ===
        "exercise_history_session_exercise_set_unique_idx"
    ) {
      return res.status(409).json({
        message: "Esta serie ya está registrada.",
      });
    }

    // Gestionamos los conflictos con el estado del plan
    // o con el identificador de la sesión deportiva.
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

    // Registramos los errores inesperados sin exponer datos sensibles.
    console.error("Error inesperado al registrar la serie.");

    // Devolvemos un error interno del servidor.
    return res.status(500).json({
      message: "Error al registrar la serie.",
    });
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
    // Gestionamos los ejercicios inexistentes o que no pertenecen al usuario.
    if (error.message === "Ejercicio programado no encontrado.") {
      return res.status(404).json({
        message: error.message,
      });
    }

    // Registramos los errores inesperados.
    console.error("Error inesperado al recuperar el historial del ejercicio.");

    // Devolvemos un error interno del servidor.
    return res.status(500).json({
      message: "Error al recuperar el historial del ejercicio.",
    });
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
    // Gestionamos los ejercicios que no existen en el catálogo.
    if (error.message === "Ejercicio no encontrado.") {
      return res.status(404).json({
        message: error.message,
      });
    }

    // Registramos los errores inesperados.
    console.error(
      "Error inesperado al recuperar el historial global del ejercicio.",
    );

    // Devolvemos un error interno del servidor.
    return res.status(500).json({
      message: "Error al recuperar el historial global del ejercicio.",
    });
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
    // Gestionamos los entrenamientos inexistentes
    // o que no pertenecen al usuario.
    if (error.message === "Entrenamiento no encontrado.") {
      return res.status(404).json({
        message: error.message,
      });
    }

    // Registramos los errores inesperados.
    console.error(
      "Error inesperado al recuperar el progreso del entrenamiento.",
    );

    // Devolvemos un error interno del servidor.
    return res.status(500).json({
      message: "Error al recuperar el progreso del entrenamiento.",
    });
  }
};
// ======================================================
// BLOQUE 8: ELIMINACIÓN DE REGISTROS DEL HISTORIAL
// ======================================================

// Eliminamos un registro deportivo del propio usuario.
const deleteExerciseHistory = async (req, res) => {
  try {
    // Recuperamos el identificador del registro desde la URL.
    const { id } = req.params;

    // Recuperamos el identificador del usuario autenticado.
    const userId = req.user.id;

    // Solicitamos la eliminación del registro comprobando su propietario.
    await workoutService.deleteExerciseHistory(id, userId);

    // Confirmamos la eliminación sin devolver contenido.
    return res.status(204).send();
  } catch (error) {
    // Gestionamos los registros inexistentes
    // o que no pertenecen al usuario.
    if (error.message === "Registro del historial no encontrado.") {
      return res.status(404).json({
        message: error.message,
      });
    }

    // Registramos los errores inesperados sin exponer datos sensibles.
    console.error("Error inesperado al eliminar el registro deportivo.");

    // Devolvemos un error interno del servidor.
    return res.status(500).json({
      message: "Error al eliminar el registro del historial.",
    });
  }
};
// ======================================================
// BLOQUE 9: EXPORTACIONES
// ======================================================

// Exportamos las funciones del controlador de entrenamientos.
export {
  getWorkoutById,
  getWorkoutExerciseById,
  registerSet,
  getExerciseHistory,
  getGlobalExerciseHistory,
  getWorkoutProgress,
  deleteExerciseHistory,
};
