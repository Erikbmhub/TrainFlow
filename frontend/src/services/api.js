import axios from "axios";

// Creamos una instancia de Axios para TrainFlow.
const api = axios.create({
  // Obtenemos la URL del backend desde el archivo .env.
  baseURL: import.meta.env.VITE_API_URL,

  // Configuramos el formato JSON para las peticiones.
  headers: {
    "Content-Type": "application/json",
  },
});

// Exportamos la instancia de Axios.
export default api;