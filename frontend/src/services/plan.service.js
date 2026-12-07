import api from "./api";

// ========================================
// 1. GENERAR UN PLAN DE ENTRENAMIENTO
// ========================================

const createPlan = async (parameters) => {
  try {
    const response = await api.post("/plans", parameters);
    return response.data;
  } catch (error) {
    console.error("Error al generar el plan:", error.message);
    throw error;
  }
};

// ========================================
// 2. OBTENER TODOS LOS PLANES
// ========================================

const getPlans = async () => {
  try {
    const response = await api.get("/plans");
    return response.data;
  } catch (error) {
    console.error("Error al obtener los planes:", error.message);
    throw error;
  }
};

// ========================================
// 3. OBTENER EL PLAN ACTIVO
// ========================================

const getActivePlan = async () => {
  try {
    const response = await api.get("/plans/active");
    return response.data;
  } catch (error) {
    console.error("Error al obtener el plan activo:", error.message);
    throw error;
  }
};

// ========================================
// 4. OBTENER EL DETALLE DE UN PLAN
// ========================================

const getPlanById = async (id) => {
  try {
    const response = await api.get(`/plans/${id}`);
    return response.data;
  } catch (error) {
    console.error("Error al obtener el detalle del plan:", error.message);
    throw error;
  }
};

// ========================================
// 5. ACTUALIZAR EL ESTADO DE UN PLAN
// ========================================

const updatePlanStatus = async (id, status) => {
  try {
    const response = await api.patch(`/plans/${id}/status`, {
      status,
    });

    return response.data;
  } catch (error) {
    console.error("Error al actualizar el estado del plan:", error.message);
    throw error;
  }
};
// ======================================================
// 6. RECUPERAR EL PROGRESO DEL PLAN
// ======================================================

const getPlanProgress = async (id) => {
  try {
    // Consultamos el progreso del ciclo deportivo.
    const response = await api.get(`/plans/${id}/progress`);

    // Devolvemos los datos recuperados.
    return response.data;
  } catch (error) {
    // Registramos y propagamos el error.
    console.error("Error al recuperar el progreso del plan:", error.message);

    throw error;
  }
};
// ======================================================
// 7. EXPORTACIÓN DE FUNCIONES
// ======================================================

export {
  createPlan,
  getPlans,
  getActivePlan,
  getPlanById,
  updatePlanStatus,
  getPlanProgress,
};
