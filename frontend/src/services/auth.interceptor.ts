import { isAxiosError, CanceledError } from "axios";

import type {
  AxiosInstance,
  InternalAxiosRequestConfig,
  AxiosResponse,
} from "axios";

import {
  getSessionGeneration,
  getSessionEpoch,
  getSessionUserId,
  hasCsrfCookie,
  hasConfirmedRecovery,
  isSessionTransitionPending,
  refreshSessionOnce,
} from "./session.service";

import {
  SessionRecoveryError,
  MissingCsrfCookieError,
  SessionIdentityChangedError,
} from "./session.errors";

// ========================================
// 1. COMPROBACIÓN DE VIGENCIA DE PETICIONES
// ========================================

// Comprobamos que la petición pertenece al ciclo
// y a la identidad actualmente confirmados.
const isSessionRequestCurrent = (
  config: InternalAxiosRequestConfig,
): boolean => {
  return (
    config._sessionEpoch === getSessionEpoch() &&
    config._expectedUserId === getSessionUserId() &&
    !isSessionTransitionPending()
  );
};

// ========================================
// 2. IDENTIFICACIÓN DE PETICIONES
// ========================================

// Identificamos las peticiones protegidas y evitamos
// que se ejecuten durante un cambio de sesión.
const trackSessionRequest = (
  config: InternalAxiosRequestConfig,
): InternalAxiosRequestConfig => {
  // Bloqueamos las peticiones durante una transición.
  if (isSessionTransitionPending()) {
    throw new CanceledError("Existe un cambio de sesión en curso.");
  }

  // Registramos los identificadores de la sesión.
  config._sessionGeneration ??= getSessionGeneration();
  config._sessionEpoch ??= getSessionEpoch();

  // Registramos la identidad únicamente la primera vez.
  // Conservamos null como una identidad no confirmada.
  if (config._expectedUserId === undefined) {
    config._expectedUserId = getSessionUserId();
  }

  // Rechazamos las peticiones que ya no pertenecen
  // al ciclo o a la identidad actualmente confirmados.
  if (!isSessionRequestCurrent(config)) {
    throw new CanceledError("La petición pertenece a una sesión anterior.");
  }

  // Solo permitimos consultar la identidad inicial
  // cuando todavía no conocemos al usuario.
  if (
    config._expectedUserId === null &&
    config.url !== "/auth/me"
  ) {
    throw new CanceledError(
      "La petición requiere una identidad confirmada.",
    );
  }

  if (typeof config._expectedUserId === "string") {
    config.headers.set(
      "x-expected-user-id",
      config._expectedUserId,
    );
  } else {
    config.headers.delete("x-expected-user-id");
  }

  return config;
};

// ========================================
// 3. ENDPOINTS EXCLUIDOS DE RENOVACIÓN
// ========================================

// Evitamos renovar la sesión desde operaciones
// propias de autenticación.
const excludedPaths = new Set([
  "/auth/login",
  "/auth/register",
  "/auth/refresh",
  "/auth/logout",
]);

// ========================================
// 4. REGISTRO DE INTERCEPTORES
// ========================================

export const setupAuthInterceptor = (
  api: AxiosInstance,
  onSessionExpired: (expectedEpoch: number) => void,
  reconcileIdentity: (userId: string, epoch: number, generation: number) => Promise<void>,
): (() => void) => {
  // Compartimos la comprobación incluso con los reintentos del mismo grupo
  // que terminan después de la lectura. No guardamos resultados entre grupos.
  const retryGroups = new Map<string, { pending: number; check?: Promise<void> }>();
  const retryGroupKey = (config: InternalAxiosRequestConfig): string =>
    `${config._sessionEpoch}:${config._sessionGeneration}`;
  const requestInterceptor = api.interceptors.request.use(trackSessionRequest);

  const responseInterceptor = api.interceptors.response.use(
    (response: AxiosResponse): AxiosResponse => {
      // Descartamos respuestas que ya no pertenecen
      // al ciclo o a la identidad confirmados.
      if (!isSessionRequestCurrent(response.config)) {
        throw new CanceledError(
          "La respuesta ya no pertenece a una sesión vigente.",
        );
      }

      return response;
    },

    async (error: unknown): Promise<AxiosResponse> => {
      // Comprobamos que el error procede de Axios
      // y contiene la configuración de la petición.
      if (!isAxiosError(error) || !error.config) {
        throw error;
      }

      const config = error.config;

      // Descartamos errores de peticiones antiguas.
      if (!isSessionRequestCurrent(config)) {
        throw new CanceledError(
          "El error pertenece a una petición que ya no está vigente.",
        );
      }

      // Un conflicto de identidad no debe provocar una renovación.
      if (
        error.response?.status === 409 &&
        error.response.data?.code === "SESSION_IDENTITY_CHANGED"
      ) {
        if (config._sessionEpoch !== undefined) {
          onSessionExpired(config._sessionEpoch);
        }

        throw new SessionIdentityChangedError();
      }

      // Solo intentamos recuperar la sesión ante un 401.
      if (error.response?.status !== 401) {
        throw error;
      }

      // Excluimos las operaciones propias de autenticación.
      if (excludedPaths.has(config.url ?? "")) {
        throw error;
      }

      // Sin identidad confirmada, solo evitamos la renovación cuando
      // tampoco existe cookie CSRF: en ese caso no hay sesión que renovar.
      // Si existe CSRF, puede haber refresh válido tras una recarga con
      // access caducado, aunque la identidad aún no esté en memoria.
      if (
        config.url === "/auth/me" &&
        config._expectedUserId === null &&
        !hasCsrfCookie()
      ) {
        throw error;
      }

      // Limitamos cada petición a un único reintento.
      if (config._retry) {
        const group = retryGroups.get(retryGroupKey(config));
        if (group && typeof config._expectedUserId === "string" &&
            config._sessionEpoch !== undefined && config._sessionGeneration !== undefined) {
          group.check ??= reconcileIdentity(config._expectedUserId, config._sessionEpoch, config._sessionGeneration);
          await group.check;
          if (!isSessionRequestCurrent(config)) {
            throw new CanceledError("La petición ya no pertenece a la sesión vigente.");
          }
        }
        throw new SessionRecoveryError(
          "No se ha podido recuperar la autenticación tras el reintento.",
        );
      }

      // Comprobamos que existen los metadatos necesarios.
      if (
        config._sessionEpoch === undefined ||
        config._sessionGeneration === undefined
      ) {
        throw new SessionRecoveryError(
          "No se puede identificar el ciclo de la petición.",
        );
      }

      // Diferenciamos la ausencia de protección CSRF
      // de una sesión definitivamente inválida.
      if (!hasCsrfCookie()) {
        throw new MissingCsrfCookieError();
      }

      // Permitimos un único reintento por petición.
      config._retry = true;

      try {
        // Comprobamos si existe una recuperación posterior
        // confirmada para el mismo ciclo y usuario.
        const canReuseRecovery =
          typeof config._expectedUserId === "string" &&
          hasConfirmedRecovery(
            config._sessionEpoch,
            config._sessionGeneration,
            config._expectedUserId,
          );

        // Si no podemos reutilizar una recuperación
        // confirmada, comprobamos nuevamente la sesión.
        if (!canReuseRecovery) {
          const renewal = await refreshSessionOnce();

          // Comprobamos la vigencia tras la recuperación.
          if (!isSessionRequestCurrent(config)) {
            throw new CanceledError(
              "La recuperación pertenece a una sesión anterior.",
            );
          }

          // Verificamos la identidad recuperada cuando
          // conocíamos al usuario original.
          if (
            typeof config._expectedUserId === "string" &&
            renewal.user.id !== config._expectedUserId
          ) {
            throw new SessionIdentityChangedError();
          }
        }
      } catch (refreshError: unknown) {
        // Descartamos errores de recuperaciones antiguas.
        if (!isSessionRequestCurrent(config)) {
          throw new CanceledError(
            "La recuperación ya no pertenece a una sesión vigente.",
          );
        }

        // Invalidamos la autenticación local si detectamos
        // que la recuperación pertenece a otro usuario.
        if (
          refreshError instanceof SessionIdentityChangedError ||
          (
            isAxiosError(refreshError) &&
            refreshError.response?.status === 409 &&
            refreshError.response.data?.code === "SESSION_IDENTITY_CHANGED"
          )
        ) {
          onSessionExpired(config._sessionEpoch);

          throw refreshError;
        }

        // Invalidamos la sesión si el backend rechaza
        // la recuperación y no existe otra posterior
        // confirmada para la identidad original.
        if (
          isAxiosError(refreshError) &&
          refreshError.response?.status === 401 &&
          (typeof config._expectedUserId !== "string" ||
            !hasConfirmedRecovery(
              config._sessionEpoch,
              config._sessionGeneration,
              config._expectedUserId,
            ))
        ) {
          onSessionExpired(config._sessionEpoch);
        }

        throw refreshError;
      }

      // Comprobamos nuevamente la vigencia antes
      // de repetir la petición original.
      if (!isSessionRequestCurrent(config)) {
        throw new CanceledError(
          "No se puede reintentar una petición de otra sesión.",
        );
      }

      // Eliminamos la cabecera CSRF anterior para que
      // Axios utilice la cookie actualizada.
      config.headers.delete("x-csrf-token");

      // Registramos la generación vigente.
      config._sessionGeneration = getSessionGeneration();

      // Reintentamos la petición con las cookies renovadas.
      const key = retryGroupKey(config);
      const group = retryGroups.get(key) ?? { pending: 0 };
      retryGroups.set(key, group);
      group.pending++;
      try {
        return await api.request(config);
      } finally {
        if (--group.pending === 0) retryGroups.delete(key);
      }
    },
  );

  // Eliminamos ambos interceptores cuando sea necesario.
  return () => {
    api.interceptors.request.eject(requestInterceptor);
    api.interceptors.response.eject(responseInterceptor);
  };
};
