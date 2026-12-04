// Importamos las dependencias.
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";

// Importamos las rutas.
import healthRoutes from "./routes/health.routes.js";
import planRoutes from "./routes/plan.routes.js";

// Creamos la aplicación Express.
const app = express();

// ==============================
// MIDDLEWARES GLOBALES
// ==============================

// Configuramos las cabeceras de seguridad HTTP.
app.use(helmet());

// Permitimos peticiones desde nuestro frontend.
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
  }),
);

// Registramos las peticiones HTTP en la consola.
app.use(morgan("dev"));

// Permitimos recibir datos en formato JSON.
app.use(express.json());

// Permitimos recibir datos de formularios.
app.use(express.urlencoded({ extended: true }));
// ==============================
// RUTAS DE LA API
// ==============================

// Ruta para comprobar el estado de la API.
app.use("/api/health", healthRoutes);

// Registramos las rutas de gestión de planes.
app.use("/api/plans", planRoutes);

// Exportamos la aplicación Express.
export default app;
