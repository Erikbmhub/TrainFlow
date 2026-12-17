// ======================================================
// BLOQUE 1: IMPORTACIONES Y CONFIGURACIÓN
// ======================================================

// Importamos Router de Express.
import { Router } from "express";

// Importamos los controladores de planes.
import * as planController from "../controllers/plan.controller.ts";

// Importamos los middlewares de seguridad.
import { requireAuth } from "../middlewares/auth.middleware.ts";
import { requireCsrf } from "../middlewares/csrf.middleware.js";

// Importamos los validadores.
import {
  validateCreatePlan,
  validatePlanId,
  validatePlanStatus,
  validateRequest,
} from "../validators/plan.validator.js";

// Creamos el router de planes.
const router = Router();

// Exigimos autenticación en todas las rutas de planes.
router.use(requireAuth);

// ======================================================
// BLOQUE 2: RUTAS DE GESTIÓN DE PLANES
// ======================================================

// Creamos un nuevo plan de entrenamiento.
router.post(
  "/",
  requireCsrf,
  validateCreatePlan,
  validateRequest,
  planController.createPlan,
);

// Recuperamos todos los planes del usuario autenticado.
router.get("/", planController.getPlans);

// Recuperamos el plan activo.
router.get("/active", planController.getActivePlan);

// Recuperamos un plan completo por su identificador.
router.get("/:id", validatePlanId, validateRequest, planController.getPlanById);
// Recuperamos el progreso del ciclo deportivo.
router.get(
  "/:id/progress",
  validatePlanId,
  validateRequest,
  planController.getPlanProgress,
);

// Actualizamos el estado de un plan.
router.patch(
  "/:id/status",
  requireCsrf,
  validatePlanId,
  validatePlanStatus,
  validateRequest,
  planController.updatePlanStatus,
);
// Eliminamos un plan del propio usuario con protección CSRF.
router.delete(
  "/:id",
  requireCsrf,
  validatePlanId,
  validateRequest,
  planController.deletePlan,
);
// ======================================================
// BLOQUE 3: EXPORTACIÓN
// ======================================================

// Exportamos el router de planes.
export default router;
