import { SessionLockUnavailableError } from "./session.errors";

// ========================================
// 1. CONFIGURACIÓN DE LA COORDINACIÓN
// ========================================

// Identificamos el bloqueo y el canal compartidos
// entre las pestañas de TrainFlow del mismo origen.
const SESSION_LOCK_NAME = "trainflow-auth-session";

const SESSION_CHANNEL_NAME = "trainflow-auth-events";

// Identificamos esta instancia de la aplicación.
// No representa al usuario ni contiene credenciales.
let instanceId: string | null = null;

const getInstanceId = (): string => {
  if (instanceId === null) {
    instanceId = crypto.randomUUID();
  }

  return instanceId;
};

// ========================================
// 2. TIPOS DE EVENTOS DE SESIÓN
// ========================================

export type SessionEvent =
  | "session-renewed"
  | "session-changed"
  | "session-closed"
  | "session-invalidated";

// Identificamos el evento y la instancia emisora.
interface SessionMessage {
  event: SessionEvent;
  senderId: string;
}

// Validamos los tipos de eventos admitidos.
const isSessionEvent = (value: unknown): value is SessionEvent => {
  return (
    value === "session-renewed" ||
    value === "session-changed" ||
    value === "session-closed" ||
    value === "session-invalidated"
  );
};

// Validamos la estructura completa del mensaje.
const isSessionMessage = (value: unknown): value is SessionMessage => {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  return (
    "event" in value &&
    "senderId" in value &&
    isSessionEvent(value.event) &&
    typeof value.senderId === "string" &&
    value.senderId.length > 0
  );
};

// ========================================
// 3. COMPROBACIÓN DE COMPATIBILIDAD
// ========================================

// Comprobamos si el navegador dispone de Web Locks.
export const supportsSessionLock = (): boolean => {
  return (
    typeof navigator !== "undefined" &&
    typeof navigator.locks?.request === "function"
  );
};

// Comprobamos si el navegador dispone de BroadcastChannel
// y puede generar identificadores de instancia.
export const supportsSessionChannel = (): boolean => {
  return (
    typeof BroadcastChannel !== "undefined" &&
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  );
};

// ========================================
// 4. BLOQUEO COMPARTIDO DE SESIÓN
// ========================================

// Ejecutamos una operación de autenticación
// bajo un bloqueo exclusivo entre pestañas.
export const withSessionLock = async <T>(
  operation: () => Promise<T>,
): Promise<T> => {
  // No simulamos una coordinación segura si el
  // navegador no admite el mecanismo de bloqueo.
  if (!supportsSessionLock()) {
    throw new SessionLockUnavailableError();
  }

  // El navegador libera el bloqueo cuando termina
  // la operación, tanto si finaliza como si falla.
  let acquired = false;
  try {
    return await navigator.locks.request(SESSION_LOCK_NAME, { mode: "exclusive" }, () => {
      acquired = true;
      return operation();
    });
  } catch (error: unknown) {
    if (!acquired) throw new SessionLockUnavailableError();
    throw error;
  }
};

// ========================================
// 5. PUBLICACIÓN DE EVENTOS DE SESIÓN
// ========================================

// Comunicamos un cambio de sesión a las demás
// pestañas sin transmitir credenciales ni datos personales.
export const publishSessionEvent = (event: SessionEvent): void => {
  if (!supportsSessionChannel()) {
    throw new Error("El navegador no admite la comunicación entre sesiones.");
  }

  const message: SessionMessage = {
    event,
    senderId: getInstanceId(),
  };

  const channel = new BroadcastChannel(SESSION_CHANNEL_NAME);

  try {
    channel.postMessage(message);
  } finally {
    // Liberamos los recursos del canal de publicación.
    channel.close();
  }
};

// ========================================
// 6. SUSCRIPCIÓN A EVENTOS DE SESIÓN
// ========================================

// Escuchamos los cambios de autenticación comunicados
// por otras instancias de TrainFlow del mismo origen.
export const subscribeSessionEvents = (
  onEvent: (event: SessionEvent) => void,
): (() => void) => {
  if (!supportsSessionChannel()) {
    throw new Error("El navegador no admite la comunicación entre sesiones.");
  }

  const currentInstanceId = getInstanceId();

  const channel = new BroadcastChannel(SESSION_CHANNEL_NAME);

  const handleMessage = (message: MessageEvent<unknown>): void => {
    // Ignoramos mensajes con una estructura incorrecta.
    if (!isSessionMessage(message.data)) {
      return;
    }

    // Evitamos procesar nuestros propios eventos.
    if (message.data.senderId === currentInstanceId) {
      return;
    }

    onEvent(message.data.event);
  };

  channel.addEventListener("message", handleMessage);

  // Eliminamos el listener y cerramos el canal
  // cuando deja de ser necesario.
  return () => {
    channel.removeEventListener("message", handleMessage);
    channel.close();
  };
};

// ========================================
// 7. PUBLICACIÓN CONTROLADA DE EVENTOS
// ========================================

// Intentamos comunicar un cambio de sesión sin
// convertir un fallo de comunicación en un error
// de la operación de autenticación original.
export const tryPublishSessionEvent = (event: SessionEvent): boolean => {
  try {
    publishSessionEvent(event);

    return true;
  } catch {
    // No exponemos credenciales ni datos de sesión.
    console.warn("[AUTH] No se pudo comunicar el cambio de sesión.");

    return false;
  }
};
