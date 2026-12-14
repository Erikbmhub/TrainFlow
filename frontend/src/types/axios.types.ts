import "axios";

// ========================================
// 1. AMPLIACIÓN DE LOS TIPOS DE AXIOS
// ========================================

// Ampliamos la configuración de Axios con metadatos
// internos para controlar la recuperación de sesión.
declare module "axios" {
  interface AxiosRequestConfig {
    // Indica si la petición ya ha sido reintentada.
    _retry?: boolean;

    // Identifica la generación de autenticación.
    _sessionGeneration?: number;

    // Identifica el ciclo de vida de la sesión.
    _sessionEpoch?: number;

    // Identifica al usuario al que pertenece la petición.
    _expectedUserId?: string | null;
  }
}
