
import {
  validateRegistration,
  validateLoginInput,
} from "./auth.validator.ts";

// Adaptador entre Express y los validadores TypeScript.
const validateBody = (validator) => {
  return async (req, res, next) => {
    try {
      const result = await validator(req.body);

      if (!result.ok) {
        return res.status(400).json({
          message: "Los datos enviados no son válidos.",
          errors: result.errors.map(({ field, message }) => ({
            path: field,
            msg: message,
          })),
        });
      }

      // Conservamos únicamente los campos validados.
      req.body = result.data;

      return next();
    } catch (error) {
      return next(error);
    }
  };
};

// Validación del registro.
const validateRegister = validateBody(validateRegistration);

// Validación del inicio de sesión.
const validateLogin = validateBody(validateLoginInput);

export { validateLogin, validateRegister };
