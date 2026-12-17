// ======================================================
// BLOQUE 1: IMPORTACIONES
// ======================================================

import { sendSportError } from "./sport-error-response.ts";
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
    return sendSportError(res, error, "createPlan");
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
    return sendSportError(res, error, "getPlans");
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
    return sendSportError(res, error, "getActivePlan");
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

    return res.status(200).json(plan);
  } catch (error) {
    return sendSportError(res, error, "getPlanById");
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
    return sendSportError(res, error, "updatePlanStatus");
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
    return sendSportError(res, error, "getPlanProgress");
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
    return sendSportError(res, error, "deletePlan");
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
