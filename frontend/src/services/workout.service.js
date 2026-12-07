import api from "./api";

// ========================================
// 1. OBTENER EL DETALLE DE UN ENTRENAMIENTO
// ========================================

const getWorkoutById = async (id) => {
  try {
    const response = await api.get(`/workouts/${id}`);

    return response.data;
  } catch (error) {
    console.error("Error al obtener el entrenamiento:", error.message);

    throw error;
  }
};

// ========================================
// 2. OBTENER UN EJERCICIO PROGRAMADO
// ========================================

const getWorkoutExerciseById = async (id) => {
  try {
    const response = await api.get(`/workout-exercises/${id}`);

    return response.data;
  } catch (error) {
    console.error("Error al obtener el ejercicio programado:", error.message);

    throw error;
  }
};

// ========================================
// 3. REGISTRAR UNA SERIE
// ========================================

const registerSet = async (id, setData) => {
  try {
    const response = await api.post(`/workout-exercises/${id}/sets`, setData);

    return response.data;
  } catch (error) {
    console.error("Error al registrar la serie:", error.message);

    throw error;
  }
};

// ========================================
// 4. OBTENER EL HISTORIAL DE UN EJERCICIO
// ========================================

const getExerciseHistory = async (id) => {
  try {
    const response = await api.get(`/workout-exercises/${id}/history`);

    return response.data;
  } catch (error) {
    console.error(
      "Error al obtener el historial del ejercicio:",
      error.message,
    );

    throw error;
  }
};
// ========================================
// 5. OBTENER EL HISTORIAL GLOBAL DEL EJERCICIO
// ========================================

const getGlobalExerciseHistory = async (id) => {
  try {
    // Consultamos el historial mediante el ID del catálogo.
    const response = await api.get(`/exercises/${id}/history`);

    // Devolvemos los registros recuperados.
    return response.data;
  } catch (error) {
    // Registramos y propagamos el error.
    console.error(
      "Error al obtener el historial global del ejercicio:",
      error.message,
    );

    throw error;
  }
};
// ========================================
// 6. RECUPERAR EL PROGRESO DEL ENTRENAMIENTO
// ========================================

const getWorkoutProgress = async (id) => {
  try {
    // Consultamos el progreso persistido del entrenamiento.
    const response = await api.get(`/workouts/${id}/progress`);

    // Devolvemos los datos recuperados.
    return response.data;
  } catch (error) {
    // Registramos y propagamos el error.
    console.error(
      "Error al recuperar el progreso del entrenamiento:",
      error.message,
    );

    throw error;
  }
};
// ========================================
// 7. EXPORTACIÓN DE FUNCIONES
// ========================================

export {
  getWorkoutById,
  getWorkoutExerciseById,
  registerSet,
  getExerciseHistory,
  getGlobalExerciseHistory,
  getWorkoutProgress,
};
