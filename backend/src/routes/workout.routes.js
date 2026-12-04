// ======================================================
// BLOQUE 1: IMPORTACIONES
// ======================================================

// Importamos Router de Express.
import { Router } from "express";

// Importamos el controlador de entrenamientos.
import * as workoutController from "../controllers/workout.controller.js";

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

// ======================================================
// BLOQUE 3: RUTAS DE ENTRENAMIENTOS
// ======================================================

// Recuperamos un entrenamiento completo.
router.get(
  "/workouts/:id",
  validateWorkoutId,
  validateRequest,
  workoutController.getWorkoutById,
);

// ======================================================
// BLOQUE 4: RUTAS DE EJERCICIOS PROGRAMADOS
// ======================================================

// Recuperamos un ejercicio programado.
router.get(
  "/workout-exercises/:id",
  validateWorkoutId,
  validateRequest,
  workoutController.getWorkoutExerciseById,
);

// Registramos una serie realizada.
router.post(
  "/workout-exercises/:id/sets",
  validateWorkoutId,
  validateRegisterSet,
  validateRequest,
  workoutController.registerSet,
);

// Recuperamos el historial de un ejercicio programado.
router.get(
  "/workout-exercises/:id/history",
  validateWorkoutId,
  validateRequest,
  workoutController.getExerciseHistory,
);

// ======================================================
// BLOQUE 5: EXPORTACIÓN
// ======================================================

// Exportamos el router.
export default router;
