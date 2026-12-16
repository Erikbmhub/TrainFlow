// ======================================================
// BLOQUE 1: IMPORTACIONES
// ======================================================

// Importamos los métodos de validación.
import { validFrequency } from "../training-engine/templates.ts";
import { body, param, validationResult } from "express-validator";


// ======================================================
// BLOQUE 2: VALIDACIÓN DE CREACIÓN DEL PLAN
// ======================================================

// Validamos los parámetros necesarios para crear un plan.
const validateCreatePlan = [
  // Validamos el sexo.
  body("gender")
    .isIn(["male", "female"])
    .withMessage("Sexo no válido."),

  // Validamos la modalidad de entrenamiento.
  body("goal")
    .isIn(["strength", "hybrid"])
    .withMessage("Modalidad de entrenamiento no válida."),

  body("level").optional().isString().isIn(["beginner", "intermediate", "expert"]),
  body("days_per_cycle")
    .custom((value, { req }) => ["number","string"].includes(typeof value) && /^[3-6]$/.test(String(value)) && validFrequency(req.body.level, Number(value)))
    .withMessage("Frecuencia incompatible con el nivel seleccionado.")
    .toInt(),

  // Validamos la duración de la sesión.
  body("session_minutes")
    .isIn([60, 90])
    .withMessage("La duración debe ser de 60 o 90 minutos.")
    .toInt(),
];


// ======================================================
// BLOQUE 3: VALIDACIÓN DEL IDENTIFICADOR
// ======================================================

// Validamos que el identificador tenga formato UUID.
const validatePlanId = [
  param("id")
    .isUUID()
    .withMessage("Identificador del plan no válido."),
];


// ======================================================
// BLOQUE 4: VALIDACIÓN DEL ESTADO
// ======================================================

// Validamos el nuevo estado del plan.
const validatePlanStatus = [
  body("status")
    .isIn(["active", "paused", "completed", "abandoned"])
    .withMessage("Estado del plan no válido."),
];


// ======================================================
// BLOQUE 5: GESTIÓN DE ERRORES DE VALIDACIÓN
// ======================================================

// Comprobamos si existen errores de validación.
const validateRequest = (req, res, next) => {
  const errors = validationResult(req);

  // Si existen errores, devolvemos una respuesta HTTP 400.
  if (!errors.isEmpty()) {
    return res.status(400).json({
      message: "Error de validación.",
      errors: errors.array(),
    });
  }

  // Si no existen errores, continuamos al controlador.
  next();
};


// ======================================================
// BLOQUE 6: EXPORTACIONES
// ======================================================

// Exportamos los validadores y el middleware.
export {
  validateCreatePlan,
  validatePlanId,
  validatePlanStatus,
  validateRequest,
};