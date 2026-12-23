// ========================================
// 1. ERROR DE RECUPERACIÓN DE SESIÓN
// ========================================

// Indica que no podemos recuperar la autenticación
// sin confirmar que la sesión sea definitivamente inválida.
export class SessionRecoveryError extends Error {
  constructor(message = "No se puede recuperar la sesión.") {
    super(message);

    this.name = "SessionRecoveryError";
  }
}

// ========================================
// 2. AUSENCIA DE COOKIE CSRF
// ========================================

// Identifica específicamente la ausencia de la cookie
// necesaria para solicitar la renovación de sesión.
export class MissingCsrfCookieError extends SessionRecoveryError {
  constructor() {
    super("No se puede renovar la sesión porque falta la cookie CSRF.");

    this.name = "MissingCsrfCookieError";
  }
}

// ========================================
// 3. CAMBIO DE IDENTIDAD DE SESIÓN
// ========================================

// Identifica que la sesión recuperada pertenece
// a un usuario diferente del esperado.
export class SessionIdentityChangedError extends SessionRecoveryError {
  constructor() {
    super("La identidad de la sesión ha cambiado.");

    this.name = "SessionIdentityChangedError";
  }
}

export class SessionLockUnavailableError extends Error {
  constructor() {
    super("No se pudo obtener el bloqueo de sesión.");
    this.name = "SessionLockUnavailableError";
  }
}
