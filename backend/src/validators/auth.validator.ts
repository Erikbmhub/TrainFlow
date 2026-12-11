import { body, matchedData, validationResult } from "express-validator";

type RegistrationInput = {
  username: string;
  email: string;
  password: string;
};

type RegistrationValidation =
  | { ok: true; data: RegistrationInput }
  | { ok: false; errors: { field: string; message: string }[] };

const registrationRules = [
  body("username")
    .isString()
    .withMessage("El nombre de usuario debe ser texto.")
    .bail()
    .isLength({ min: 3, max: 12 })
    .withMessage("El nombre de usuario debe tener entre 3 y 12 caracteres.")
    .bail()
    .not().matches(/[^A-Za-z0-9_-]/u)
    .withMessage("Usa solo letras ASCII, números, guiones y guiones bajos.")
    .bail()
    .matches(/[A-Za-z].*[A-Za-z].*[A-Za-z]/u)
    .withMessage("El nombre de usuario debe contener al menos tres letras."),

  body("email")
    .isString()
    .withMessage("El correo electrónico debe ser texto.")
    .bail()
    .customSanitizer((email: string) => email.trim().toLowerCase())
    .isLength({ min: 1, max: 255 })
    .withMessage("El correo electrónico debe tener entre 1 y 255 caracteres.")
    .bail()
    .isEmail()
    .withMessage("El correo electrónico no es válido."),

  body("password")
    .isString()
    .withMessage("La contraseña debe ser texto.")
    .bail()
    .custom((password: string) => {
      const length = Array.from(password).length;
      return length >= 8 && length <= 20;
    })
    .withMessage("La contraseña debe tener entre 8 y 20 caracteres.")
    .bail()
    .not().matches(/[\s\p{White_Space}]/u)
    .withMessage("La contraseña debe escribirse sin espacios en blanco."),
];

export async function validateRegistration(input: unknown): Promise<RegistrationValidation> {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    return {
      ok: false,
      errors: [{ field: "body", message: "El registro requiere un objeto JSON." }],
    };
  }

  // Los sanitizadores trabajan sobre una copia y matchedData selecciona los campos conocidos.
  const request = { body: { ...input } };
  await Promise.all(registrationRules.map((rule) => rule.run(request)));

  const errors = validationResult(request);
  if (!errors.isEmpty()) {
    return {
      ok: false,
      errors: errors.array({ onlyFirstError: true }).map((error) => ({
        field: error.type === "field" ? error.path : "body",
        message: String(error.msg),
      })),
    };
  }

  return { ok: true, data: matchedData<RegistrationInput>(request) };
}
