// ======================================================
// BLOQUE 1: IMPORTACIONES
// ======================================================

// Importamos Router de Express.
import { Router } from "express";

// Importamos el controlador de entrenamientos.
import * as workoutController from "../controllers/workout.controller.js";

// Importamos los middlewares de seguridad.
import { requireAuth } from "../middlewares/auth.middleware.ts";
import { requireCsrf } from "../middlewares/csrf.middleware.js";

// Importamos los validadores.
import {
  validateWorkoutId,
  validateRegisterSet,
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
    "/workout-exercises",
    "/exercises/:id/history",
    "/exercise-history",
  ],
  requireAuth,
);
// ======================================================
// BLOQUE 3: RUTAS DE ENTRENAMIENTOS
// ======================================================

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
// BLOQUE 6: ELIMINACIÓN DE REGISTROS DEL HISTORIAL
// ======================================================

// Eliminamos un registro deportivo del usuario con protección CSRF.
router.delete(
  "/exercise-history/:id",
  requireCsrf,
  validateWorkoutId,
  validateRequest,
  workoutController.deleteExerciseHistory,
);
// ======================================================
// BLOQUE 7: EXPORTACIÓN
// ======================================================

// Exportamos el router.
export default router;
