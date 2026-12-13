// ========================================
// 1. ROLES Y SUSCRIPCIONES
// ========================================

// Roles disponibles en la plataforma.
export type UserRole = "user" | "admin";

// Tipos de suscripción disponibles.
export type SubscriptionType = "free" | "premium";

// ========================================
// 2. DATOS DE ENTRADA
// ========================================

// Datos necesarios para registrar un usuario.
export interface RegisterData {
  username: string;
  email: string;
  password: string;
}

// Datos necesarios para iniciar sesión.
export interface LoginData {
  identifier: string;
  password: string;
}

// ========================================
// 3. IDENTIDAD DEL USUARIO
// ========================================

// Datos comunes de la identidad pública del usuario.
export interface AuthenticatedUser {
  id: string;
  username: string;
  role: UserRole;
  subscription_type: SubscriptionType;
}

// ========================================
// 4. RESPUESTAS DE AUTENTICACIÓN
// ========================================

// Respuesta del registro, login y renovación.
export interface AuthResponse {
  message: string;
  user: AuthenticatedUser;
}

// Respuesta de la consulta del usuario autenticado.
export interface CurrentUserResponse {
  user: AuthenticatedUser;
}

// ========================================
// 5. RESPUESTAS DE ERROR
// ========================================

// Error de validación asociado a un campo.
export interface AuthFieldError {
  path: string;
  msg: string;
}

// Respuesta de error de la API de autenticación.
export interface AuthErrorResponse {
  message: string;
  errors?: AuthFieldError[];
}
