// Roles disponibles en la plataforma.
export type UserRole = "user" | "admin";

// Tipos de suscripción disponibles.
export type SubscriptionType = "free" | "premium";

// Identidad del usuario autenticado.
export interface AuthenticatedUser {
  id: string;
  username: string;
  role: UserRole;
  subscription_type: SubscriptionType;
  sessionId: string;
}