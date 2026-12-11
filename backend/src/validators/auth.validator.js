import { body, validationResult } from "express-validator";

const validateRequest = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(400).json({
      message: "Los datos enviados no son válidos.",
      errors: errors.array().map(({ path, msg }) => ({ path, msg })),
    });
  }

  return next();
};

const validateRegister = [
  body("username")
    .isString()
    .withMessage("El nombre de usuario es obligatorio.")
    .matches(/^[A-Za-z0-9_-]{3,12}$/)
    .withMessage("El nombre de usuario no tiene un formato válido."),
  body("email")
    .isEmail()
    .withMessage("El correo electrónico no es válido.")
    .normalizeEmail(),
  body("password")
    .isString()
    .isLength({ min: 8, max: 128 })
    .withMessage("La contraseña debe tener entre 8 y 128 caracteres."),
];

const validateLogin = [
  body("email")
    .isEmail()
    .withMessage("El correo electrónico no es válido.")
    .normalizeEmail(),
  body("password")
    .isString()
    .isLength({ min: 1, max: 128 })
    .withMessage("La contraseña es obligatoria."),
];

export { validateLogin, validateRegister, validateRequest };
