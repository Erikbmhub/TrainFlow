// ========================================
// 1. ROLES Y SUSCRIPCIONES
// ========================================

// Roles disponibles en la plataforma.
export type UserRole = "user" | "admin";

// Tipos de suscripción disponibles.
export type SubscriptionType = "free" | "premium";

export type UUID = string;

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
  id: UUID;
  username: string;
  role: UserRole;
  subscription_type: SubscriptionType;
}

// Perfil completo devuelto por registro, login y renovación.
export interface AuthenticatedUserProfile extends AuthenticatedUser {
  email?: string;
  profile_image_url?: string | null;
  is_active?: boolean;
  email_verified?: boolean;
  created_at?: string;
  updated_at?: string;
}

// ========================================
// 4. RESPUESTAS DE AUTENTICACIÓN
// ========================================

// Respuesta del registro, login y renovación.
export interface AuthResponse {
  message: string;
  user: AuthenticatedUserProfile;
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
// ========================================
// 6. CONTEXTO DE AUTENTICACIÓN
// ========================================

// Estados posibles durante el ciclo de vida de la sesión.
export type AuthStatus =
  | "loading"
  | "authenticated"
  | "unauthenticated"
  | "error";

// Contrato compartido por los componentes de autenticación.
export interface AuthContextValue {
  user: AuthenticatedUser | null;
  status: AuthStatus;
  isAuthenticated: boolean;
  loading: boolean;
  login: (data: LoginData) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => Promise<void>;
  restoreSession: () => Promise<void>;
}
// ========================================
// 7. RESULTADO DE RECUPERACIÓN DE SESIÓN
// ========================================

// Identificamos cómo se ha recuperado la autenticación.
export type SessionRecoverySource = "renewed" | "reused";

// Resultado común de una renovación real o
// de la reutilización de una sesión válida.
export interface SessionRecoveryResult {
  user: AuthenticatedUser;
  source: SessionRecoverySource;
}
