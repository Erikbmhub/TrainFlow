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
  getCurrentUserDirect,
  login as loginRequest,
  register as registerRequest,
  logout as logoutRequest,
} from "../services/auth.service";

import {
  deferRemoteChange,
  runSessionTransition,
  getSessionEpoch,
  getSessionGeneration,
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
  // ESTADO DE AUTENTICACIÓN
  // ========================================

  const [user, setUser] = useState<AuthenticatedUser | null>(null);

  const [status, setStatus] = useState<AuthStatus>("loading");

  // Recordamos si hemos confirmado previamente
  // una sesión autenticada.
  const hasAuthenticatedSession = useRef(false);
  const mounted = useRef(false);
  const checkingRemote = useRef(false);
  const remoteCheckRequested = useRef(false);

  // ========================================
  // INVALIDACIÓN DE SESIÓN
  // ========================================

  const handleSessionExpired = useCallback((expectedEpoch: number): void => {
    // Una petición antigua no debe invalidar
    // una sesión posterior.
    if (!mounted.current || !invalidateSession(expectedEpoch)) {
      return;
    }

    setSessionUserId(null);

    hasAuthenticatedSession.current = false;

    setUser(null);
    setStatus("unauthenticated");
  }, []);

  // ========================================
  // CONFIRMACIÓN DE SESIÓN
  // ========================================

  const handleSessionSuccess = useCallback(
    (response: CurrentUserResponse, expectedEpoch: number): void => {
      // Descartamos respuestas de ciclos anteriores.
      if (!mounted.current || expectedEpoch !== getSessionEpoch() || isSessionTransitionPending()) {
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
  // GESTIÓN DE ERRORES DE SESIÓN
  // ========================================

  const handleSessionError = useCallback(
    (error: unknown, expectedEpoch: number): void => {
      // Ignoramos errores de sesiones anteriores.
      if (!mounted.current || expectedEpoch !== getSessionEpoch() || isSessionTransitionPending()) {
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
      if (isAxiosError(error) && (
        error.response?.status === 401 ||
        (error.response?.status === 409 &&
          error.response.data?.code === "SESSION_IDENTITY_CHANGED")
      )) {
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
  // RECONCILIACIÓN Y RESTAURACIÓN DE SESIÓN
  // ========================================

  // Un aviso puede haberse entregado tarde. Ocultamos la vista y solo
  // reconfirmamos al mismo usuario, sin refresh ni cambio de cuenta.
  const checkRemoteIdentity = useCallback(async () => {
    const epoch = getSessionEpoch();
    if (!mounted.current || getSessionUserId() === null) {
      handleSessionExpired(epoch);
      return;
    }
    if (!invalidateSession(epoch)) return;
    setUser(null);
    setStatus("loading");
    // Un nuevo aviso descarta la lectura en curso. Agrupamos los avisos
    // recibidos durante esa lectura en una sola comprobación posterior.
    remoteCheckRequested.current = true;
    if (checkingRemote.current) return;
    checkingRemote.current = true;
    try {
      while (mounted.current && remoteCheckRequested.current) {
        remoteCheckRequested.current = false;
        const expectedUserId = getSessionUserId();
        if (expectedUserId === null || isSessionTransitionPending()) return;
        const checkEpoch = getSessionEpoch();
        try {
          const response = await getCurrentUserDirect(expectedUserId);
          handleSessionSuccess(response, checkEpoch);
        } catch (error) {
          handleSessionError(error, checkEpoch);
        }
      }
    } finally {
      checkingRemote.current = false;
    }
  }, [handleSessionExpired, handleSessionSuccess, handleSessionError]);

  const restoreSession = useCallback(async (): Promise<void> => {
    if (isSessionTransitionPending() || checkingRemote.current) return;

    // Si queda una identidad esperada, reintentamos su lectura directa, no
    // la restauración inicial que puede renovar las credenciales.
    if (getSessionUserId() !== null) {
      await checkRemoteIdentity();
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
  }, [checkRemoteIdentity, handleSessionSuccess, handleSessionError]);

  const reconcileRetriedRequest = useCallback(async (userId: string, epoch: number, generation: number) => {
    const isCurrent = () => mounted.current && getSessionEpoch() === epoch &&
      getSessionGeneration() === generation && getSessionUserId() === userId && !isSessionTransitionPending();

    if (!isCurrent()) return;
    try {
      const response = await getCurrentUserDirect(userId);
      if (isCurrent() && response.user.id !== userId) handleSessionExpired(epoch);
    } catch (error: unknown) {
      if (!isCurrent() || !invalidateSession(epoch)) return;
      handleSessionError(error, getSessionEpoch());
    }
  }, [handleSessionExpired, handleSessionError]);

  const handleRemoteSessionEvent = useCallback(
    (event: SessionEvent): void => {
      if (event === "session-renewed") return;
      if (deferRemoteChange()) {
        if (getSessionUserId() !== null) {
          setUser(null);
          setStatus("loading");
        }
        return;
      }
      void checkRemoteIdentity();
    },
    [checkRemoteIdentity],
  );

  // ========================================
  // REGISTRO DE USUARIO
  // ========================================

  const register = useCallback(async (data: RegisterData): Promise<void> => {
    await runSessionTransition(async () => {
      const response = await registerRequest(data);

      // Confirmamos la identidad devuelta por el backend.
      if (!mounted.current) return;
      setSessionUserId(response.user.id);

      hasAuthenticatedSession.current = true;

      setUser(response.user);
      setStatus("authenticated");

      // Comunicamos el cambio a las demás pestañas.
      tryPublishSessionEvent("session-changed");
    }, checkRemoteIdentity);
  }, [checkRemoteIdentity]);

  // ========================================
  // INICIO DE SESIÓN
  // ========================================

  const login = useCallback(async (data: LoginData): Promise<void> => {
    await runSessionTransition(async () => {
      const response = await loginRequest(data);

      // Confirmamos la identidad autenticada.
      if (!mounted.current) return;
      setSessionUserId(response.user.id);

      hasAuthenticatedSession.current = true;

      setUser(response.user);
      setStatus("authenticated");

      // Comunicamos el cambio a las demás pestañas.
      tryPublishSessionEvent("session-changed");
    }, checkRemoteIdentity);
  }, [checkRemoteIdentity]);

  // ========================================
  // CIERRE DE SESIÓN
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
          if (!mounted.current) return;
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
      if (!mounted.current) return;
      setSessionUserId(null);

      hasAuthenticatedSession.current = false;

      setUser(null);
      setStatus("unauthenticated");

      // Comunicamos el cierre a las demás pestañas.
      tryPublishSessionEvent("session-closed");
    }, checkRemoteIdentity);
  }, [checkRemoteIdentity]);

  // ========================================
  // INICIALIZACIÓN DE AUTENTICACIÓN
  // ========================================

  useEffect(() => {
    let active = true;
    mounted.current = true;

    // Registramos los interceptores de autenticación.
    const cleanupInterceptor = setupAuthInterceptor(api, handleSessionExpired, reconcileRetriedRequest);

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
      mounted.current = false;
      remoteCheckRequested.current = false;

      cleanupChannel?.();

      cleanupInterceptor();
    };
  }, [
    handleSessionExpired,
    handleSessionSuccess,
    handleSessionError,
    handleRemoteSessionEvent,
    reconcileRetriedRequest,
  ]);

  // ========================================
  // VALOR DEL CONTEXTO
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
  // PROVIDER DE AUTENTICACIÓN
  // ========================================

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
