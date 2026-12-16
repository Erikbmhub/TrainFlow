import { SportError } from "../services/workout-session.domain.ts";
// ======================================================
// BLOQUE 1: IMPORTACIONES
// ======================================================

// Importamos el servicio de gestión de planes.
import { TemplateError } from "../training-engine/templates.ts";
import * as planService from "../services/plan.service.js";

// ======================================================
// BLOQUE 2: CREACIÓN DEL PLAN
// ======================================================

// Creamos un nuevo plan de entrenamiento.
const createPlan = async (req, res) => {
  try {
    // Recuperamos los parámetros del formulario.
    const parameters = req.body;

    // Recuperamos el identificador del usuario autenticado.
    const userId = req.user.id;

    // Creamos el plan asociado a su propietario.
    const plan = await planService.createPlan(parameters, userId);

    // Devolvemos el plan creado correctamente.
    return res.status(201).json({
      message: "Plan de entrenamiento creado correctamente.",
      plan,
    });
  } catch (error) {
    if (error instanceof TemplateError) return res.status(422).json({ message: error.message });
    // Gestionamos los conflictos por tener otro plan activo.
    if (
      error.message === "Ya existe un plan de entrenamiento activo." ||
      (error.name === "SequelizeUniqueConstraintError" &&
        error.parent?.constraint === "training_plans_user_active_idx")
    ) {
      return res.status(409).json({
        message: "Ya existe un plan de entrenamiento activo.",
      });
    }

    // Registramos los errores inesperados.
    console.error("Error inesperado al crear el plan.");

    // Devolvemos un error interno del servidor.
    return res.status(500).json({
      message: "Error al crear el plan de entrenamiento.",
    });
  }
};
// ======================================================
// BLOQUE 3: CONSULTA DE PLANES
// ======================================================

// 3.1. Recuperamos todos los planes del usuario autenticado.
const getPlans = async (req, res) => {
  try {
    const userId = req.user.id;

    // Recuperamos únicamente los planes del usuario.
    const plans = await planService.getPlans(userId);

    // Devolvemos el listado de planes.
    return res.status(200).json(plans);
  } catch (error) {
    console.error("Error inesperado al recuperar los planes.");

    return res.status(500).json({
      message: "Error al recuperar los planes de entrenamiento.",
    });
  }
};
// 3.2. Recuperamos el plan activo del usuario autenticado.
const getActivePlan = async (req, res) => {
  try {
    const userId = req.user.id;

    // Recuperamos el plan activo del usuario.
    const plan = await planService.getActivePlan(userId);

    // Devolvemos el plan activo o null.
    return res.status(200).json(plan);
  } catch (error) {
    console.error("Error inesperado al recuperar el plan activo.");

    return res.status(500).json({
      message: "Error al recuperar el plan activo.",
    });
  }
};
// 3.3. Recuperamos un plan completo comprobando su propietario.
const getPlanById = async (req, res) => {
  try {
    // Recuperamos el identificador de la URL.
    const { id } = req.params;

    // Recuperamos el identificador del usuario autenticado.
    const userId = req.user.id;

    // Recuperamos el plan comprobando su propietario.
    const plan = await planService.getPlanById(id, userId);

    // Comprobamos que el plan exista.
    if (!plan) {
      return res.status(404).json({
        message: "Plan de entrenamiento no encontrado.",
      });
    }

    // Devolvemos el plan con sus sesiones y ejercicios.
    return res.status(200).json(plan);
  } catch (error) {
    // Registramos los errores inesperados sin exponer datos sensibles.
    console.error("Error inesperado al recuperar el plan.");

    return res.status(500).json({
      message: "Error al recuperar el plan de entrenamiento.",
    });
  }
};
// ======================================================
// BLOQUE 4: ACTUALIZACIÓN DEL ESTADO DEL PLAN
// ======================================================

// Actualizamos el estado de un plan de entrenamiento del propio usuario.
const updatePlanStatus = async (req, res) => {
  try {
    // Recuperamos el identificador del plan desde la URL.
    const { id } = req.params;

    // Recuperamos el nuevo estado desde el body.
    const { status } = req.body;

    // Recuperamos el identificador del usuario autenticado.
    const userId = req.user.id;

    // Actualizamos únicamente un plan del propio usuario.
    const plan = await planService.updatePlanStatus(id, status, userId);

    // Devolvemos el plan actualizado.
    return res.status(200).json({
      message: "Estado del plan actualizado correctamente.",
      plan,
    });
  } catch (error) {
    if (error instanceof SportError) return res.status(error.status).json({ code: error.code, message: error.message });
    // Gestionamos los planes inexistentes o que no pertenecen al usuario.
    if (error.message === "Plan de entrenamiento no encontrado.") {
      return res.status(404).json({
        message: error.message,
      });
    }

    // Gestionamos las transiciones de estado no permitidas.
    if (error.message === "Cambio de estado no permitido.") {
      return res.status(409).json({
        message: error.message,
      });
    }

    // Gestionamos los conflictos por tener otro plan activo.
    if (
      error.message === "Ya existe un plan de entrenamiento activo." ||
      (error.name === "SequelizeUniqueConstraintError" &&
        error.parent?.constraint === "training_plans_user_active_idx")
    ) {
      return res.status(409).json({
        message: "Ya existe un plan de entrenamiento activo.",
      });
    }

    // Registramos los errores inesperados sin exponer datos sensibles.
    console.error("Error inesperado al actualizar el estado del plan.");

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

    // Recuperamos el identificador del usuario autenticado.
    const userId = req.user.id;

    // Recuperamos el progreso del plan del propio usuario.
    const progress = await planService.getPlanProgress(id, userId);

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
    console.error("Error inesperado al recuperar el progreso del plan.");

    return res.status(500).json({
      message: "Error al recuperar el progreso del plan.",
    });
  }
};
// ======================================================
// BLOQUE 6: ELIMINACIÓN DE PLANES DE ENTRENAMIENTO
// ======================================================

// Eliminamos un plan de entrenamiento del propio usuario.
const deletePlan = async (req, res) => {
  try {
    // Recuperamos el identificador del plan desde la URL.
    const { id } = req.params;

    // Recuperamos el identificador del usuario autenticado.
    const userId = req.user.id;

    // Solicitamos la eliminación del plan y sus registros asociados.
    await planService.deletePlan(id, userId);

    // Confirmamos la eliminación sin devolver contenido.
    return res.status(204).send();
  } catch (error) {
    // Gestionamos los planes inexistentes o que no pertenecen al usuario.
    if (error.message === "Plan de entrenamiento no encontrado.") {
      return res.status(404).json({
        message: error.message,
      });
    }

    // Registramos los errores inesperados sin exponer datos sensibles.
    console.error("Error inesperado al eliminar el plan de entrenamiento.");

    // Devolvemos un error interno del servidor.
    return res.status(500).json({
      message: "Error al eliminar el plan de entrenamiento.",
    });
  }
};
// ======================================================
// BLOQUE 7: EXPORTACIONES
// ======================================================

// Exportamos los controladores de gestión de planes.
export {
  createPlan,
  getPlans,
  getActivePlan,
  getPlanById,
  updatePlanStatus,
  getPlanProgress,
  deletePlan,
};
