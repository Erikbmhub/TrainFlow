import { isAxiosError } from "axios";

import {
  refreshSession,
  getCurrentUser,
  getCurrentUserDirect,
} from "./auth.service";

import { withSessionLock, tryPublishSessionEvent } from "./session.coordinator";

import {
  SessionIdentityChangedError,
  SessionRecoveryError,
  MissingCsrfCookieError,
} from "./session.errors";

import type {
  AuthenticatedUser,
  SessionRecoveryResult,
  CurrentUserResponse,
} from "../types/auth.types";

// ========================================
// 1. CONTROL DE RENOVACIÓN CONCURRENTE
// ========================================

// Compartimos la recuperación pendiente entre las peticiones.
let refreshPromise: Promise<SessionRecoveryResult> | null = null;

// Identificamos las recuperaciones completadas correctamente.
let sessionGeneration = 0;

// Consultamos la generación actual de la sesión.
export const getSessionGeneration = (): number => {
  return sessionGeneration;
};

// ========================================
// 2. CICLO DE VIDA DE LA SESIÓN
// ========================================

// Identificamos los cambios de sesión.
let sessionEpoch = 0;

// Consultamos el ciclo de vida actual.
export const getSessionEpoch = (): number => {
  return sessionEpoch;
};

// Invalidamos las referencias de las peticiones anteriores.
export const advanceSessionEpoch = (): void => {
  sessionEpoch += 1;
};

// ========================================
// 3. INVALIDACIÓN CONTROLADA DE SESIÓN
// ========================================

// Invalidamos únicamente el ciclo de sesión vigente
// y evitamos interferir con una transición en curso.
export const invalidateSession = (expectedEpoch: number): boolean => {
  if (expectedEpoch !== sessionEpoch || sessionTransitionPending) {
    return false;
  }

  advanceSessionEpoch();

  return true;
};

// ========================================
// 4. COMPROBACIÓN DE COOKIE CSRF
// ========================================

// Comprobamos si existe una cookie CSRF disponible.
// No accedemos a los tokens de autenticación HttpOnly.
export const hasCsrfCookie = (): boolean => {
  return document.cookie
    .split(";")
    .some((cookie) => cookie.trim().startsWith("trainflow_csrf="));
};

// ========================================
// 5. COMPROBACIÓN DE IDENTIDAD Y VIGENCIA
// ========================================

// Verificamos que la recuperación pertenece
// al ciclo y a la identidad esperados.
const validateRecovery = (
  expectedEpoch: number,
  expectedUserId: string | null,
  recoveredUser?: AuthenticatedUser,
): void => {
  // Comprobamos que el ciclo continúa vigente.
  if (expectedEpoch !== getSessionEpoch() || sessionTransitionPending) {
    throw new SessionRecoveryError(
      "La recuperación pertenece a una sesión anterior.",
    );
  }

  // Comprobamos que la identidad local no ha cambiado.
  if (expectedUserId !== getSessionUserId()) {
    throw new SessionIdentityChangedError();
  }

  // Si conocíamos al usuario original, verificamos
  // que la identidad recuperada coincide.
  if (
    recoveredUser !== undefined &&
    expectedUserId !== null &&
    recoveredUser.id !== expectedUserId
  ) {
    throw new SessionIdentityChangedError();
  }
};

// ========================================
// 6. RECUPERACIÓN COORDINADA DE SESIÓN
// ========================================

// Compartimos la recuperación pendiente dentro
// de la pestaña y coordinamos su ejecución entre pestañas.
export const refreshSessionOnce = (): Promise<SessionRecoveryResult> => {
  // Impedimos iniciar recuperaciones durante una transición.
  if (sessionTransitionPending) {
    return Promise.reject(new Error("Existe un cambio de sesión en curso."));
  }

  if (refreshPromise === null) {
    // Conservamos el ciclo y la identidad originales.
    const expectedEpoch = getSessionEpoch();
    const expectedUserId = getSessionUserId();

    refreshPromise = withSessionLock(
      async (): Promise<SessionRecoveryResult> => {
        // Comprobamos la vigencia después de obtener el bloqueo.
        validateRecovery(expectedEpoch, expectedUserId);

        // Intentamos reutilizar una sesión que otra
        // pestaña podría haber recuperado previamente.
        try {
          const response = await getCurrentUserDirect();

          validateRecovery(expectedEpoch, expectedUserId, response.user);

          registerConfirmedRecovery(response.user.id);

          return {
            user: response.user,
            source: "reused",
          };
        } catch (error: unknown) {
          // Solo intentamos renovar si la consulta directa
          // devuelve un error de autenticación 401.
          if (!isAxiosError(error) || error.response?.status !== 401) {
            throw error;
          }
        }

        // Comprobamos nuevamente la vigencia antes de renovar.
        validateRecovery(expectedEpoch, expectedUserId);

        // La cookie podría haber desaparecido
        // mientras esperábamos obtener el bloqueo.
        if (!hasCsrfCookie()) {
          throw new MissingCsrfCookieError();
        }

        // Solicitamos una renovación real al backend.
        const response = await refreshSession(expectedUserId);

        // Verificamos la identidad recuperada antes
        // de aceptar el resultado.
        validateRecovery(expectedEpoch, expectedUserId, response.user);

        registerConfirmedRecovery(response.user.id);

        // Comunicamos la renovación a las demás pestañas.
        // Un fallo de comunicación no modifica el resultado
        // de la renovación completada por el backend.
        tryPublishSessionEvent("session-renewed");

        return {
          user: response.user,
          source: "renewed",
        };
      },
    ).finally(() => {
      // Liberamos la referencia al finalizar la operación.
      refreshPromise = null;
    });
  }

  return refreshPromise;
};

// ========================================
// 7. ESPERA DE RECUPERACIÓN PENDIENTE
// ========================================

// Esperamos a que termine una recuperación antes de
// ejecutar una operación que cambie la sesión.
export const waitForPendingRefresh = async (): Promise<void> => {
  if (refreshPromise !== null) {
    try {
      await refreshPromise;
    } catch {
      // Una recuperación fallida no debe impedir
      // un nuevo login, registro o intento de logout.
    }
  }
};

// ========================================
// 8. CONTROL DE CAMBIOS DE SESIÓN
// ========================================

// Indicamos si existe un cambio de sesión en curso.
let sessionTransitionPending = false;
let remoteChangePending = false;

// Los avisos no contienen identidad. Basta recordar si hubo alguno
// desde la última confirmación local, incluso mientras esperamos el lock.
export const deferRemoteChange = (): boolean => {
  if (!sessionTransitionPending) return false;
  remoteChangePending = true;
  return true;
};

// Consultamos si se está modificando la sesión.
export const isSessionTransitionPending = (): boolean => {
  return sessionTransitionPending;
};

// Ejecutamos una operación de cambio de sesión
// evitando transiciones simultáneas dentro de la
// pestaña y entre pestañas coordinadas.
export const runSessionTransition = async <T>(
  operation: () => Promise<T>,
  onRemoteChange: () => void,
): Promise<T> => {
  if (sessionTransitionPending) {
    throw new Error("Ya existe una operación de autenticación en curso.");
  }

  sessionTransitionPending = true;

  // Invalidamos las peticiones del ciclo anterior.
  advanceSessionEpoch();

  try {
    // Esperamos la recuperación local antes de
    // solicitar el bloqueo compartido.
    await waitForPendingRefresh();

    // Coordinamos login, registro y logout con
    // las renovaciones de las demás pestañas.
    return await withSessionLock(operation);
  } finally {
    // Liberamos el bloqueo local incluso si
    // la operación falla.
    sessionTransitionPending = false;
    if (remoteChangePending) {
      remoteChangePending = false;
      onRemoteChange();
    }
  }
};

// ========================================
// 9. CONSULTA COORDINADA DE SESIÓN
// ========================================

// Compartimos la consulta de identidad pendiente
// únicamente dentro del mismo ciclo de sesión.
let currentUserPromise: Promise<CurrentUserResponse> | null = null;
let currentUserEpoch: number | null = null;

// Evitamos consultas simultáneas redundantes de identidad.
export const getCurrentUserOnce = (): Promise<CurrentUserResponse> => {
  if (sessionTransitionPending) {
    return Promise.reject(new Error("Existe un cambio de sesión en curso."));
  }

  const epoch = getSessionEpoch();

  // Reutilizamos la consulta si pertenece al ciclo vigente.
  if (currentUserPromise !== null && currentUserEpoch === epoch) {
    return currentUserPromise;
  }

  // Creamos una nueva consulta para el ciclo actual.
  const request = getCurrentUser().finally(() => {
    // Una consulta antigua no debe limpiar
    // la referencia de una consulta posterior.
    if (currentUserPromise === request) {
      currentUserPromise = null;
      currentUserEpoch = null;
    }
  });

  currentUserPromise = request;
  currentUserEpoch = epoch;

  return request;
};

// ========================================
// 10. IDENTIDAD CONFIRMADA DE LA SESIÓN
// ========================================

// Conservamos únicamente el identificador del usuario
// cuya identidad ha sido confirmada por el backend.
let sessionUserId: string | null = null;

// Consultamos la última identidad confirmada.
export const getSessionUserId = (): string | null => {
  return sessionUserId;
};

// Actualizamos la referencia de identidad cuando
// se confirma o se limpia una sesión.
export const setSessionUserId = (userId: string | null): void => {
  sessionUserId = userId;
  // Solo absorbe avisos anteriores a este resultado, no los que
  // lleguen entre la confirmación y la liberación del bloqueo.
  if (sessionTransitionPending) remoteChangePending = false;
};

// ========================================
// 11. REGISTRO DE LA ÚLTIMA RECUPERACIÓN
// ========================================

// Asociamos cada recuperación confirmada con
// su ciclo de sesión, generación e identidad.
interface ConfirmedSessionRecovery {
  epoch: number;
  generation: number;
  userId: string;
}

// Conservamos únicamente la última recuperación.
let lastConfirmedRecovery: ConfirmedSessionRecovery | null = null;

// Registramos una recuperación completada correctamente.
const registerConfirmedRecovery = (userId: string): void => {
  sessionGeneration += 1;

  lastConfirmedRecovery = {
    epoch: getSessionEpoch(),
    generation: getSessionGeneration(),
    userId,
  };
};

// Comprobamos si existe una recuperación posterior
// que pertenece al mismo ciclo y usuario esperado.
export const hasConfirmedRecovery = (
  expectedEpoch: number,
  previousGeneration: number,
  expectedUserId: string,
): boolean => {
  return (
    lastConfirmedRecovery !== null &&
    !isSessionTransitionPending() &&
    expectedEpoch === getSessionEpoch() &&
    expectedUserId === getSessionUserId() &&
    lastConfirmedRecovery.epoch === expectedEpoch &&
    lastConfirmedRecovery.generation === getSessionGeneration() &&
    lastConfirmedRecovery.generation > previousGeneration &&
    lastConfirmedRecovery.userId === expectedUserId
  );
};
