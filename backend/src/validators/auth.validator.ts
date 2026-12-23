import { body, matchedData, validationResult } from "express-validator";
const USERNAME_PATTERN = /^[A-Za-z0-9_-]{3,12}$(?![\s\S])/u;
const USERNAME_MIN_LETTERS = /[A-Za-z].*[A-Za-z].*[A-Za-z]/u;
const PASSWORD_WHITESPACE = /[\s\p{White_Space}]/u;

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
    .matches(USERNAME_PATTERN)
    .withMessage("Usa solo letras ASCII, números, guiones y guiones bajos.")
    .bail()
    .matches(USERNAME_MIN_LETTERS)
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
    .not()
    .matches(PASSWORD_WHITESPACE)
    .withMessage("La contraseña debe escribirse sin espacios en blanco."),
];

export async function validateRegistration(
  input: unknown,
): Promise<RegistrationValidation> {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    return {
      ok: false,
      errors: [
        { field: "body", message: "El registro requiere un objeto JSON." },
      ],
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

type LoginInput = {
  identifier: string;
  password: string;
};

type LoginValidation =
  | { ok: true; data: LoginInput }
  | { ok: false; errors: { field: string; message: string }[] };

const loginRules = [
  body("identifier")
    .isString()
    .withMessage("Introduce tu usuario o correo electrónico.")
    .bail()
    .customSanitizer((identifier: string) => identifier.trim().toLowerCase())
    .isLength({ min: 1, max: 255 })
    .withMessage("El identificador no tiene una longitud válida.")
    .bail()
    .custom(async (identifier: string) => {
      if (identifier.includes("@")) {
        const request = { body: { email: identifier } };

        await body("email").isEmail().run(request);

        return validationResult(request).isEmpty() ? true : Promise.reject();
      }

      if (
        !USERNAME_PATTERN.test(identifier) ||
        !USERNAME_MIN_LETTERS.test(identifier)
      ) {
        throw new Error("Nombre de usuario no válido.");
      }

      return true;
    })
    .withMessage("El usuario o correo electrónico no es válido."),

  body("password")
    .isString()
    .withMessage("La contraseña debe ser texto.")
    .bail()
    .custom((password: string) => {
      const length = Array.from(password).length;
      return length >= 1 && length <= 20;
    })
    .withMessage("La contraseña no tiene una longitud válida."),
];

export async function validateLoginInput(
  input: unknown,
): Promise<LoginValidation> {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    return {
      ok: false,
      errors: [
        {
          field: "body",
          message: "El login requiere un objeto JSON.",
        },
      ],
    };
  }

  const data = input as Record<string, unknown>;

  const request = {
    body: {
      identifier: Object.hasOwn(data, "identifier")
        ? data.identifier
        : data.email,
      password: data.password,
    },
  };

  await Promise.all(loginRules.map((rule) => rule.run(request)));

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

  return {
    ok: true,
    data: matchedData<LoginInput>(request),
  };
}
