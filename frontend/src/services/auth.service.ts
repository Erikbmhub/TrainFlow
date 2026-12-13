import api from "./api";

import type {
  RegisterData,
  LoginData,
  AuthResponse,
  CurrentUserResponse,
} from "../types/auth.types";

// ========================================
// 1. REGISTRO DE USUARIO
// ========================================

// Enviamos los datos de registro y recibimos la identidad del usuario.
export const register = async (data: RegisterData): Promise<AuthResponse> => {
  const response = await api.post<AuthResponse>("/auth/register", data);

  return response.data;
};

// ========================================
// 2. INICIO DE SESIÓN
// ========================================

// Enviamos las credenciales de acceso del usuario.
export const login = async (data: LoginData): Promise<AuthResponse> => {
  const response = await api.post<AuthResponse>("/auth/login", data);

  return response.data;
};

// ========================================
// 3. CONSULTA DEL USUARIO AUTENTICADO
// ========================================

// Recuperamos la identidad asociada a la sesión actual.
export const getCurrentUser = async (): Promise<CurrentUserResponse> => {
  const response = await api.get<CurrentUserResponse>("/auth/me");

  return response.data;
};

// ========================================
// 4. RENOVACIÓN DE SESIÓN
// ========================================

// Solicitamos la renovación de las cookies de sesión.
export const refreshSession = async (): Promise<AuthResponse> => {
  const response = await api.post<AuthResponse>("/auth/refresh");

  return response.data;
};

// ========================================
// 5. CIERRE DE SESIÓN
// ========================================

// Solicitamos la revocación de la sesión en el backend.
export const logout = async (): Promise<void> => {
  await api.post("/auth/logout");
};
