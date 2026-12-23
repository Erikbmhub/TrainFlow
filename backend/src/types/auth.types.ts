// Roles disponibles en la plataforma.
export type UserRole = "user" | "admin";

// Tipos de suscripción disponibles.
export type SubscriptionType = "free" | "premium";

export type UUID = string;

// Identidad mínima disponible en el contexto de una petición autenticada.
export interface AuthenticatedIdentity {
  id: string;
  username: string;
  role: UserRole;
  subscription_type: SubscriptionType;
}

// Contexto interno de Express; sessionId no forma parte del DTO público.
export interface AuthenticatedUser extends AuthenticatedIdentity {
  sessionId: string;
}

// DTO público completo serializado por registro, login y refresh.
export interface AuthenticatedUserProfile extends AuthenticatedIdentity {
  email?: string;
  profile_image_url?: string | null;
  is_active?: boolean;
  email_verified?: boolean;
  created_at?: string;
  updated_at?: string;
}
