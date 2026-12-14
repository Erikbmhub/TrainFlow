import { useState, useCallback, useEffect, useRef } from "react";

import type { ReactNode } from "react";

import { isAxiosError } from "axios";

import { AuthContext } from "./AuthContext";

import api from "../services/api";

import { setupAuthInterceptor } from "../services/auth.interceptor";

import {
  tryPublishSessionEvent,
  subscribeSessionEvents,
  supportsSessionChannel,
} from "../services/session.coordinator";

import type { SessionEvent } from "../services/session.coordinator";

import { MissingCsrfCookieError } from "../services/session.errors";

import {
  login as loginRequest,
  register as registerRequest,
  logout as logoutRequest,
} from "../services/auth.service";

import {
  runSessionTransition,
  getSessionEpoch,
  getSessionUserId,
  isSessionTransitionPending,
  invalidateSession,
  getCurrentUserOnce,
  setSessionUserId,
} from "../services/session.service";

import type {
  AuthenticatedUser,
  AuthStatus,
  AuthContextValue,
  LoginData,
  RegisterData,
  CurrentUserResponse,
} from "../types/auth.types";

// ========================================
// 1. PROPIEDADES DEL PROVIDER
// ========================================

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
  // ========================================
  // 2. ESTADO DE AUTENTICACIÓN
  // ========================================

  const [user, setUser] = useState<AuthenticatedUser | null>(null);

  const [status, setStatus] = useState<AuthStatus>("loading");

  // Recordamos si hemos confirmado previamente
  // una sesión autenticada.
  const hasAuthenticatedSession = useRef(false);

  // ========================================
  // 3. INVALIDACIÓN DE SESIÓN
  // ========================================

  const handleSessionExpired = useCallback((expectedEpoch: number): void => {
    // Una petición antigua no debe invalidar
    // una sesión posterior.
    if (!invalidateSession(expectedEpoch)) {
      return;
    }

    setSessionUserId(null);

    hasAuthenticatedSession.current = false;

    setUser(null);
    setStatus("unauthenticated");
  }, []);

  // ========================================
  // 4. REGISTRO DE USUARIO
  // ========================================

  const register = useCallback(async (data: RegisterData): Promise<void> => {
    await runSessionTransition(async () => {
      const response = await registerRequest(data);

      // Confirmamos la identidad devuelta por el backend.
      setSessionUserId(response.user.id);

      hasAuthenticatedSession.current = true;

      setUser(response.user);
      setStatus("authenticated");

      // Comunicamos el cambio a las demás pestañas.
      tryPublishSessionEvent("session-changed");
    });
  }, []);

  // ========================================
  // 5. INICIO DE SESIÓN
  // ========================================

  const login = useCallback(async (data: LoginData): Promise<void> => {
    await runSessionTransition(async () => {
      const response = await loginRequest(data);

      // Confirmamos la identidad autenticada.
      setSessionUserId(response.user.id);

      hasAuthenticatedSession.current = true;

      setUser(response.user);
      setStatus("authenticated");

      // Comunicamos el cambio a las demás pestañas.
      tryPublishSessionEvent("session-changed");
    });
  }, []);

  // ========================================
  // 6. CIERRE DE SESIÓN
  // ========================================

  const logout = useCallback(async (): Promise<void> => {
    const expectedUserId = getSessionUserId();

    if (expectedUserId === null) {
      return;
    }

    await runSessionTransition(async () => {
      // Solicitamos el cierre de la identidad confirmada.
      try {
        await logoutRequest(expectedUserId);
      } catch (error: unknown) {
        // Si las cookies pertenecen a otra cuenta,
        // limpiamos únicamente nuestra autenticación local.
        if (
          isAxiosError(error) &&
          error.response?.status === 409 &&
          error.response.data?.code === "SESSION_IDENTITY_CHANGED"
        ) {
          setSessionUserId(null);
          hasAuthenticatedSession.current = false;
          setUser(null);
          setStatus("unauthenticated");
          return;
        }

        throw error;
      }

      // Limpiamos la identidad local únicamente
      // tras completar correctamente el logout.
      setSessionUserId(null);

      hasAuthenticatedSession.current = false;

      setUser(null);
      setStatus("unauthenticated");

      // Comunicamos el cierre a las demás pestañas.
      tryPublishSessionEvent("session-closed");
    });
  }, []);

  // ========================================
  // 7. CONFIRMACIÓN DE SESIÓN
  // ========================================

  const handleSessionSuccess = useCallback(
    (response: CurrentUserResponse, expectedEpoch: number): void => {
      // Descartamos respuestas de ciclos anteriores.
      if (expectedEpoch !== getSessionEpoch() || isSessionTransitionPending()) {
        return;
      }

      // Comprobamos la identidad previamente confirmada.
      const expectedUserId = getSessionUserId();

      // No adoptamos automáticamente una cuenta
      // diferente durante la restauración.
      if (expectedUserId !== null && response.user.id !== expectedUserId) {
        handleSessionExpired(expectedEpoch);

        return;
      }

      setSessionUserId(response.user.id);

      hasAuthenticatedSession.current = true;

      setUser(response.user);
      setStatus("authenticated");
    },
    [handleSessionExpired],
  );

  // ========================================
  // 8. GESTIÓN DE ERRORES DE SESIÓN
  // ========================================

  const handleSessionError = useCallback(
    (error: unknown, expectedEpoch: number): void => {
      // Ignoramos errores de sesiones anteriores.
      if (expectedEpoch !== getSessionEpoch() || isSessionTransitionPending()) {
        return;
      }

      setUser(null);

      // Una visita sin sesión previa ni cookie CSRF
      // no constituye necesariamente un error.
      if (
        error instanceof MissingCsrfCookieError &&
        !hasAuthenticatedSession.current
      ) {
        setSessionUserId(null);

        setStatus("unauthenticated");

        return;
      }

      // Un rechazo de autenticación invalida
      // únicamente la sesión vigente.
      if (isAxiosError(error) && error.response?.status === 401) {
        handleSessionExpired(expectedEpoch);

        return;
      }

      // Diferenciamos los errores recuperables
      // de una sesión definitivamente cerrada.
      setStatus("error");
    },
    [handleSessionExpired],
  );

  // ========================================
  // 9. RESTAURACIÓN MANUAL DE SESIÓN
  // ========================================

  const restoreSession = useCallback(async (): Promise<void> => {
    if (isSessionTransitionPending()) {
      return;
    }

    const currentEpoch = getSessionEpoch();

    setStatus("loading");

    try {
      const response = await getCurrentUserOnce();

      handleSessionSuccess(response, currentEpoch);
    } catch (error: unknown) {
      handleSessionError(error, currentEpoch);
    }
  }, [handleSessionSuccess, handleSessionError]);

  // ========================================
  // 10. RECEPCIÓN DE EVENTOS ENTRE PESTAÑAS
  // ========================================

  const handleRemoteSessionEvent = useCallback(
    (event: SessionEvent): void => {
      // Una renovación no confirma por sí misma
      // ningún cambio de identidad.
      if (event === "session-renewed") {
        return;
      }

      // No adoptamos identidades de otras pestañas.
      // Invalidamos únicamente la autenticación local.
      handleSessionExpired(getSessionEpoch());

      // No publicamos otro evento para evitar
      // ciclos de invalidación entre pestañas.
    },
    [handleSessionExpired],
  );

  // ========================================
  // 11. INICIALIZACIÓN DE AUTENTICACIÓN
  // ========================================

  useEffect(() => {
    let active = true;

    // Registramos los interceptores de autenticación.
    const cleanupInterceptor = setupAuthInterceptor(api, handleSessionExpired);

    let cleanupChannel: (() => void) | null = null;

    // Suscribimos el Provider a los eventos
    // procedentes de otras pestañas.
    if (supportsSessionChannel()) {
      try {
        cleanupChannel = subscribeSessionEvents((event) => {
          if (active) {
            handleRemoteSessionEvent(event);
          }
        });
      } catch {
        console.warn(
          "[AUTH] No se pudo iniciar la comunicación entre sesiones.",
        );
      }
    }

    // Consultamos la sesión después de registrar
    // los interceptores y la suscripción al canal.
    // Evitamos iniciar la consulta desde un efecto
    // que StrictMode ya haya limpiado.
    void Promise.resolve().then(async () => {
      if (!active) {
        return;
      }

      const currentEpoch = getSessionEpoch();

      try {
        const response = await getCurrentUserOnce();

        if (active) {
          handleSessionSuccess(response, currentEpoch);
        }
      } catch (error: unknown) {
        if (active) {
          handleSessionError(error, currentEpoch);
        }
      }
    });

    // Liberamos los interceptores y el canal
    // cuando se desmonta el Provider.
    return () => {
      active = false;

      cleanupChannel?.();

      cleanupInterceptor();
    };
  }, [
    handleSessionExpired,
    handleSessionSuccess,
    handleSessionError,
    handleRemoteSessionEvent,
  ]);

  // ========================================
  // 12. VALOR DEL CONTEXTO
  // ========================================

  const value: AuthContextValue = {
    user,
    status,
    isAuthenticated: status === "authenticated" && user !== null,
    loading: status === "loading",
    login,
    register,
    logout,
    restoreSession,
  };

  // ========================================
  // 13. PROVIDER DE AUTENTICACIÓN
  // ========================================

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
