// Importamos las dependencias.
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
// Importamos Swagger y su configuración.
import swaggerUi from "swagger-ui-express";
import swaggerSpec from "./config/swagger.js";

// Importamos las rutas.
import healthRoutes from "./routes/health.routes.js";
import planRoutes from "./routes/plan.routes.js";
import workoutRoutes from "./routes/workout.routes.js";
import authRoutes from "./routes/auth.routes.js";
import { parseCookies } from "./utils/cookies.js";
import {
  handleNoteBodyError,
  noteRoute,
  skipNoteLog,
} from "./middlewares/note-privacy.middleware.ts";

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
    credentials: true,
  }),
);

// Registramos las peticiones HTTP en la consola.
app.use(morgan("dev", { skip: skipNoteLog }));

// Permitimos recibir datos en formato JSON.
app.use(express.json());
app.use((req, _res, next) => {
  req.cookies = parseCookies(req.headers.cookie);
  next();
});

// Permitimos recibir datos de formularios.
app.use(express.urlencoded({ extended: true }));
app.use(noteRoute, handleNoteBodyError);

// ==============================
// RUTAS DE LA API
// ==============================

// Configuramos las rutas de la API.
app.use("/api/health", healthRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/plans", planRoutes);
app.use("/api", workoutRoutes);

// ==============================
// DOCUMENTACIÓN SWAGGER
// ==============================

// Exponemos la especificación OpenAPI en JSON.
app.get("/api-docs.json", (req, res) => {
  res.json(swaggerSpec);
});

// Habilitamos la interfaz de documentación Swagger.
app.use(
  "/api-docs",
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec),
);

// Exportamos la aplicación Express.
export default app;
