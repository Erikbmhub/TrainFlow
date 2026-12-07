// ======================================================
// BLOQUE 1: IMPORTACIONES
// ======================================================

// Importamos el servicio de gestión de planes.
import * as planService from "../services/plan.service.js";

// ======================================================
// BLOQUE 2: CREACIÓN DEL PLAN
// ======================================================

// Creamos un nuevo plan de entrenamiento.
const createPlan = async (req, res) => {
  try {
    // Recuperamos los parámetros del formulario.
    const parameters = req.body;

    // Llamamos al servicio para crear el plan.
    const plan = await planService.createPlan(parameters);

    // Devolvemos el plan creado correctamente.
    return res.status(201).json({
      message: "Plan de entrenamiento creado correctamente.",
      plan,
    });
  } catch (error) {
    // Comprobamos si ya existe un plan activo.
    if (
      error.message === "Ya existe un plan de entrenamiento activo." ||
      error.name === "SequelizeUniqueConstraintError"
    ) {
      return res.status(409).json({
        message: "Ya existe un plan de entrenamiento activo.",
      });
    }

    // Registramos los errores inesperados.
    console.error(error);

    // Devolvemos un error interno del servidor.
    return res.status(500).json({
      message: "Error al crear el plan de entrenamiento.",
    });
  }
};
// ======================================================
// BLOQUE 3: CONSULTA DE PLANES
// ======================================================

// 3.1. Recuperamos todos los planes de entrenamiento.
const getPlans = async (req, res) => {
  try {
    // Llamamos al servicio para recuperar los planes.
    const plans = await planService.getPlans();

    // Devolvemos el listado de planes.
    return res.status(200).json(plans);
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Error al recuperar los planes de entrenamiento.",
    });
  }
};
// 3.2. Recuperamos el plan de entrenamiento activo.
const getActivePlan = async (req, res) => {
  try {
    // Llamamos al servicio para buscar el plan activo.
    const plan = await planService.getActivePlan();

    // Devolvemos el plan activo o null.
    return res.status(200).json(plan);
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Error al recuperar el plan activo.",
    });
  }
};
// 3.3. Recuperamos un plan completo por su identificador.
const getPlanById = async (req, res) => {
  try {
    // Recuperamos el identificador de la URL.
    const { id } = req.params;

    // Llamamos al servicio para recuperar el plan.
    const plan = await planService.getPlanById(id);

    // Comprobamos que el plan exista.
    if (!plan) {
      return res.status(404).json({
        message: "Plan de entrenamiento no encontrado.",
      });
    }

    // Devolvemos el plan con sus sesiones y ejercicios.
    return res.status(200).json(plan);
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Error al recuperar el plan de entrenamiento.",
    });
  }
};
// ======================================================
// BLOQUE 4: ACTUALIZACIÓN DEL ESTADO DEL PLAN
// ======================================================

// Actualizamos el estado de un plan de entrenamiento.
const updatePlanStatus = async (req, res) => {
  try {
    // Recuperamos el identificador de la URL.
    const { id } = req.params;

    // Recuperamos el nuevo estado del body.
    const { status } = req.body;

    // Llamamos al servicio para actualizar el estado.
    const plan = await planService.updatePlanStatus(id, status);

    // Devolvemos el plan actualizado.
    return res.status(200).json({
      message: "Estado del plan actualizado correctamente.",
      plan,
    });
  } catch (error) {
    // Comprobamos si el plan existe.
    if (error.message === "Plan de entrenamiento no encontrado.") {
      return res.status(404).json({
        message: error.message,
      });
    }

    // Comprobamos si existe un conflicto de estado.
    if (
      error.message === "Cambio de estado no permitido." ||
      error.message === "Ya existe un plan de entrenamiento activo." ||
      error.name === "SequelizeUniqueConstraintError"
    ) {
      return res.status(409).json({
        message:
          error.name === "SequelizeUniqueConstraintError"
            ? "Ya existe un plan de entrenamiento activo."
            : error.message,
      });
    }

    // Registramos los errores inesperados.
    console.error(error);

    // Devolvemos un error interno del servidor.
    return res.status(500).json({
      message: "Error al actualizar el estado del plan.",
    });
  }
};
// ======================================================
// BLOQUE 5: RECUPERACIÓN DEL PROGRESO DEL PLAN
// ======================================================

const getPlanProgress = async (req, res) => {
  try {
    // Recuperamos el identificador del plan.
    const { id } = req.params;

    // Consultamos el progreso del ciclo deportivo.
    const progress = await planService.getPlanProgress(id);

    // Devolvemos el progreso del plan.
    return res.status(200).json(progress);
  } catch (error) {
    // Gestionamos los planes que no existen.
    if (error.message === "Plan de entrenamiento no encontrado.") {
      return res.status(404).json({
        message: error.message,
      });
    }

    // Gestionamos los errores inesperados.
    console.error(error);

    return res.status(500).json({
      message: "Error al recuperar el progreso del plan.",
    });
  }
};
// ======================================================
// BLOQUE 6: EXPORTACIONES
// ======================================================

// Exportamos los controladores de gestión de planes.
export {
  createPlan,
  getPlans,
  getActivePlan,
  getPlanById,
  updatePlanStatus,
  getPlanProgress,
};
