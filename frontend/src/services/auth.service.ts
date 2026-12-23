import api, { authApi } from "./api";

import type {
  RegisterData,
  LoginData,
  AuthResponse,
  CurrentUserResponse,
} from "../types/auth.types";

// ========================================
// 1. REGISTRO DE USUARIO
// ========================================

// Creamos el usuario y su sesión de autenticación.
export const register = async (data: RegisterData): Promise<AuthResponse> => {
  const response = await authApi.post<AuthResponse>("/auth/register", data);

  return response.data;
};

// ========================================
// 2. INICIO DE SESIÓN
// ========================================

// Enviamos las credenciales de acceso del usuario.
export const login = async (data: LoginData): Promise<AuthResponse> => {
  const response = await authApi.post<AuthResponse>("/auth/login", data);

  return response.data;
};

// ========================================
// 3. CONSULTA DEL USUARIO AUTENTICADO
// ========================================

// Utilizamos el cliente protegido para permitir
// la renovación automática cuando sea necesaria.
export const getCurrentUser = async (): Promise<CurrentUserResponse> => {
  const response = await api.get<CurrentUserResponse>("/auth/me");

  return response.data;
};

// ========================================
// 4. CONSULTA DIRECTA DE LA SESIÓN
// ========================================

// Comprobamos la identidad sin activar los
// interceptores de renovación automática.
//
// Esta consulta podrá utilizarse dentro de un
// bloqueo compartido sin solicitar otro bloqueo.
export const getCurrentUserDirect = async (
  expectedUserId?: string,
): Promise<CurrentUserResponse> => {
  const response = await authApi.get<CurrentUserResponse>("/auth/me", {
    headers: expectedUserId ? { "x-expected-user-id": expectedUserId } : {},
  });

  return response.data;
};

// ========================================
// 5. RENOVACIÓN DE SESIÓN
// ========================================

// Renovamos las cookies sin activar el interceptor
// de recuperación automática de autenticación.
export const refreshSession = async (
  expectedUserId: string | null = null,
): Promise<AuthResponse> => {
  const response = await authApi.post<AuthResponse>(
    "/auth/refresh",
    undefined,
    {
      headers: expectedUserId
        ? { "x-expected-user-id": expectedUserId }
        : {},
    },
  );

  return response.data;
};

// ========================================
// 6. CIERRE DE SESIÓN
// ========================================

// Solicitamos la revocación de la sesión en el backend.
export const logout = async (
  expectedUserId: string,
): Promise<void> => {
  await authApi.post("/auth/logout", undefined, {
    headers: {
      "x-expected-user-id": expectedUserId,
    },
  });
};
