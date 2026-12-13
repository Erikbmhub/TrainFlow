import type { RegisterData, LoginData } from "../types/auth.types";

// ========================================
// 1. TIPOS DE VALIDACIÓN
// ========================================

// Datos del formulario de registro, incluida la confirmación.
export interface RegisterFormData extends RegisterData {
  confirmPassword: string;
}

// Errores asociados a los campos del formulario de registro.
export type RegisterErrors = Partial<Record<keyof RegisterFormData, string>>;

// Errores asociados a los campos del formulario de login.
export type LoginErrors = Partial<Record<keyof LoginData, string>>;

// ========================================
// 2. REGLAS DE VALIDACIÓN
// ========================================

// Caracteres permitidos en el nombre de usuario.
const USERNAME_PATTERN = /^[A-Za-z0-9_-]{3,12}$/u;

// Exigimos un mínimo de tres letras ASCII.
const USERNAME_MIN_LETTERS = /[A-Za-z].*[A-Za-z].*[A-Za-z]/u;

// Comprobación básica del formato del correo en el cliente.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/u;

// Detectamos espacios en blanco en la contraseña.
const PASSWORD_WHITESPACE = /[\s\p{White_Space}]/u;

// ========================================
// 3. FUNCIONES AUXILIARES
// ========================================

// Comprobamos la estructura del nombre de usuario.
const isValidUsername = (username: string): boolean => {
  return USERNAME_PATTERN.test(username) && USERNAME_MIN_LETTERS.test(username);
};

// Comprobamos el formato básico y la longitud del correo.
const isValidEmail = (email: string): boolean => {
  const normalizedEmail = email.trim();

  return normalizedEmail.length <= 255 && EMAIL_PATTERN.test(normalizedEmail);
};

// ========================================
// 4. VALIDACIÓN DEL REGISTRO
// ========================================

export const validateRegisterForm = (
  data: RegisterFormData,
): RegisterErrors => {
  const errors: RegisterErrors = {};

  // Validamos el nombre de usuario.
  if (!isValidUsername(data.username)) {
    errors.username =
      "Utiliza entre 3 y 12 caracteres, con al menos tres letras. Solo se permiten letras ASCII, números, guiones y guiones bajos.";
  }

  // Validamos el correo electrónico.
  if (!isValidEmail(data.email)) {
    errors.email = "Introduce un correo electrónico válido.";
  }

  // Validamos la longitud y los espacios de la contraseña.
  const passwordLength = Array.from(data.password).length;

  if (passwordLength < 8 || passwordLength > 20) {
    errors.password = "La contraseña debe tener entre 8 y 20 caracteres.";
  } else if (PASSWORD_WHITESPACE.test(data.password)) {
    errors.password = "La contraseña no puede contener espacios en blanco.";
  }

  // Comprobamos la confirmación de contraseña.
  if (!data.confirmPassword || data.password !== data.confirmPassword) {
    errors.confirmPassword = "Las contraseñas deben coincidir.";
  }

  return errors;
};

// ========================================
// 5. VALIDACIÓN DEL INICIO DE SESIÓN
// ========================================

export const validateLoginForm = (data: LoginData): LoginErrors => {
  const errors: LoginErrors = {};
  const identifier = data.identifier.trim();

  // Validamos el identificador como correo o nombre de usuario.
  const validIdentifier = identifier.includes("@")
    ? isValidEmail(identifier)
    : isValidUsername(identifier);

  if (!validIdentifier) {
    errors.identifier = "Introduce un nombre de usuario o correo válido.";
  }

  // Validamos la longitud de la contraseña de acceso.
  const passwordLength = Array.from(data.password).length;

  if (passwordLength < 1 || passwordLength > 20) {
    errors.password = "Introduce una contraseña válida.";
  }

  return errors;
};
