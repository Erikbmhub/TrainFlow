import axios from "axios";

// Creamos una instancia de Axios para TrainFlow.
const api = axios.create({
  // Obtenemos la URL del backend desde el archivo .env.
  baseURL: import.meta.env.VITE_API_URL,

  // Permitimos el envío y recepción de cookies de autenticación.
  withCredentials: true,

  // Identificamos la cookie y la cabecera de protección CSRF.
  xsrfCookieName: "trainflow_csrf",
  xsrfHeaderName: "x-csrf-token",

  // Permitimos incorporar el token CSRF en peticiones entre orígenes.
  withXSRFToken: true,

  // Configuramos el formato JSON para las peticiones.
  headers: {
    "Content-Type": "application/json",
  },
});

// Exportamos la instancia de Axios.
export default api;
