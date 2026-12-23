import { sessionAction } from "../controllers/workout-session.controller.ts";
import { noteExerciseId, sessionId, fields, startBody, closeBody } from "../validators/workout-session.validator.ts";
// ======================================================
// BLOQUE 1: IMPORTACIONES
// ======================================================

// Importamos Router de Express.
import { Router } from "express";

// Importamos el controlador de entrenamientos.
import * as workoutController from "../controllers/workout.controller.ts";

// Importamos los middlewares de seguridad.
import { requireAuth } from "../middlewares/auth.middleware.ts";
import { requireCsrf } from "../middlewares/csrf.middleware.js";

// Importamos los validadores.
import {
  validateWorkoutId,
  validateRegisterSet,
  recordVersion,
  validatePatch,
  validateRequest,
} from "../validators/workout.validator.js";

// ======================================================
// BLOQUE 2: CONFIGURACIÓN DEL ROUTER
// ======================================================

// Creamos el router de entrenamientos.
const router = Router();

// Exigimos autenticación en las rutas de entrenamientos,
// ejercicios programados e historial deportivo.
router.use(
  [
    "/workouts",
    "/workout-sessions",
    "/workout-exercises",
    "/exercises/:id/history",
    "/exercise-history",
  ],
  requireAuth,
);
// ======================================================
// BLOQUE 3: RUTAS DE ENTRENAMIENTOS
// ======================================================

router.get("/workouts/:id/references", validateWorkoutId, validateRequest, sessionAction("references"));
router.post("/workouts/:id/sessions", requireCsrf, validateWorkoutId,
  startBody, validateRequest, sessionAction("start"));
const execution = "/workout-sessions/:workoutSessionId";
const note = execution + "/exercises/:workoutExerciseId/note";
const noteChecks = [requireCsrf, sessionId, noteExerciseId, recordVersion(true), validateRequest];
router.put(note, noteChecks, sessionAction("saveNote"));
router.delete(note, noteChecks, sessionAction("deleteNote"));
router.get(execution, sessionId, validateRequest, sessionAction("read"));
router.post(execution + "/finish", requireCsrf, sessionId,
  closeBody(false), validateRequest, sessionAction("finished"));
router.post(execution + "/discard", requireCsrf, sessionId,
  closeBody(true), validateRequest, sessionAction("discarded"));

// Recuperamos un entrenamiento completo del propio usuario.
router.get(
  "/workouts/:id",
  validateWorkoutId,
  validateRequest,
  workoutController.getWorkoutById,
);

// Recuperamos el progreso persistido de un entrenamiento del usuario.
router.get(
  "/workouts/:id/progress",
  validateWorkoutId,
  validateRequest,
  workoutController.getWorkoutProgress,
);

// ======================================================
// BLOQUE 4: RUTAS DE EJERCICIOS PROGRAMADOS
// ======================================================

// Recuperamos un ejercicio programado perteneciente al usuario.
router.get(
  "/workout-exercises/:id",
  validateWorkoutId,
  validateRequest,
  workoutController.getWorkoutExerciseById,
);

// Registramos una serie del usuario autenticado con protección CSRF.
router.post(
  "/workout-exercises/:id/sets",
  requireCsrf,
  validateWorkoutId,
  fields("session_uuid", "set_number", "weight_kg", "reps", "duration_seconds", "distance_meters", "rpe"),
  validateRegisterSet,
  validateRequest,
  workoutController.registerSet,
);

// Recuperamos el historial de un ejercicio programado del propio usuario.
router.get(
  "/workout-exercises/:id/history",
  validateWorkoutId,
  validateRequest,
  workoutController.getExerciseHistory,
);

// ======================================================
// BLOQUE 5: RUTAS DEL HISTORIAL GLOBAL DE EJERCICIOS
// ======================================================

// Recuperamos el historial del ejercicio en todos los planes del usuario.
router.get(
  "/exercises/:id/history",
  validateWorkoutId,
  validateRequest,
  workoutController.getGlobalExerciseHistory,
);

// ======================================================
// BLOQUE 6: CORRECCIÓN DE REGISTROS DEL HISTORIAL
// ======================================================

router.patch(
  "/exercise-history/:id",
  requireCsrf,
  validateWorkoutId,
  recordVersion(true),
  fields("weight_kg", "reps", "duration_seconds", "distance_meters", "rpe"),
  validatePatch,
  validateRequest,
  workoutController.updateExerciseHistory,
);

// Eliminamos un registro deportivo del usuario con protección CSRF.
router.delete(
  "/exercise-history/:id",
  requireCsrf,
  validateWorkoutId,
  recordVersion(false),
  validateRequest,
  workoutController.deleteExerciseHistory,
);
// ======================================================
// BLOQUE 7: EXPORTACIÓN
// ======================================================

// Exportamos el router.
export default router;
