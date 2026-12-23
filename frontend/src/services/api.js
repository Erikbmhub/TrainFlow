import axios from "axios";

// ========================================
// 1. CONFIGURACIÓN HTTP COMPARTIDA
// ========================================

const apiConfig = {
  // Obtenemos la URL del backend desde el archivo .env.
  baseURL: import.meta.env.VITE_API_URL,

  // Impedimos que una URL absoluta sustituya la URL base.
  allowAbsoluteUrls: false,

  // Permitimos el envío y recepción de cookies.
  withCredentials: true,

  // Configuramos la protección CSRF.
  xsrfCookieName: "trainflow_csrf",
  xsrfHeaderName: "x-csrf-token",
  withXSRFToken: true,

  // Configuramos el formato JSON.
  headers: {
    "Content-Type": "application/json",
  },
};

// ========================================
// 2. CLIENTE DE PETICIONES PROTEGIDAS
// ========================================

// Instancia destinada a las peticiones ordinarias
// y a la consulta del usuario autenticado.
const api = axios.create(apiConfig);

// ========================================
// 3. CLIENTE DE AUTENTICACIÓN
// ========================================

// Instancia independiente para las operaciones
// que crean, renuevan o revocan una sesión.
export const authApi = axios.create(apiConfig);

// Conservamos la exportación utilizada
// por los servicios existentes.
export default api;
