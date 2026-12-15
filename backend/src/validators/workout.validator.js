// ======================================================
// BLOQUE 1: IMPORTACIONES
// ======================================================

// Importamos las herramientas de validación de Express.
import { body, param, query, validationResult } from "express-validator";

// ======================================================
// BLOQUE 2: VALIDACIÓN DEL IDENTIFICADOR
// ======================================================

// Comprobamos que el identificador recibido es un UUID válido.
const validateWorkoutId = [
  param("id").isUUID().withMessage("Identificador no válido."),
];
// ======================================================
// BLOQUE 3: VALIDACIÓN DEL REGISTRO DE SERIES
// ======================================================

// Validamos los datos enviados para registrar una serie.
const metricRules = () => [
  // Validamos el peso utilizado.
  body("weight_kg")
    .optional({ values: "null" })
    .isFloat({ min: 0, max: 9999.99 })
    .withMessage("El peso debe estar entre 0 y 9999.99 kg.")
    .toFloat(),

  // Validamos las repeticiones realizadas.
  body("reps")
    .optional({ values: "null" })
    .isInt({ min: 0, max: 2147483647 })
    .withMessage("Las repeticiones deben ser un entero no negativo.")
    .toInt(),

  // Validamos la duración del ejercicio.
  body("duration_seconds")
    .optional({ values: "null" })
    .isInt({ min: 1, max: 2147483647 })
    .withMessage("La duración debe ser un entero positivo.")
    .toInt(),

  // Validamos la distancia recorrida.
  body("distance_meters")
    .optional({ values: "null" })
    .isInt({ min: 0, max: 2147483647 })
    .withMessage("La distancia debe ser un entero no negativo.")
    .toInt(),
];

export const recordVersion = (required) => {
  const version = query("expectedVersion");
  if (!required) version.optional();
  return version.isString().matches(/^[1-9][0-9]{0,18}$/).bail()
    .custom(value => BigInt(value) <= 9223372036854775807n);
};

export const validatePatch = [
  body().custom(data => data && typeof data === "object" && !Array.isArray(data) &&
    Object.keys(data).length > 0 && Object.entries(data).every(([key, value]) =>
      Number.isFinite(value) && (key === "weight_kg" ? Number(value.toFixed(2)) === value
        : key === "rpe" ? Number(value.toFixed(1)) === value : Number.isInteger(value))))
    .withMessage("Indica valores numéricos con precisión válida."),
  ...metricRules(),
  body("rpe").optional().isFloat({ min: 1, max: 10 }).toFloat(),
];

const validateRegisterSet = [
  // Validamos el identificador de ejecución.
  body("session_uuid")
    .isUUID()
    .withMessage("Identificador de sesión no válido."),

  // Validamos el número de serie.
  body("set_number")
    .isInt({ min: 1, max: 2147483647 })
    .withMessage("El número de serie debe ser un entero positivo.")
    .toInt(),

  ...metricRules(),
  // Validamos el esfuerzo percibido.
  body("rpe")
    .isFloat({ min: 1, max: 10 })
    .withMessage("El RPE debe estar entre 1 y 10.")
    .toFloat(),
];
// ======================================================
// BLOQUE 4: GESTIÓN DE ERRORES DE VALIDACIÓN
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

  // Si no existen errores, continuamos con la petición.
  next();
};
// ======================================================
// BLOQUE 5: EXPORTACIONES
// ======================================================

// Exportamos las funciones de validación.
export { validateWorkoutId, validateRegisterSet, validateRequest };
