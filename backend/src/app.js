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
import sportPreviewRoutes from "./routes/sport-preview.routes.js";
import { isSportPreviewEnabled } from "./config/sport-preview.js";
import { parseCookies } from "./utils/cookies.js";
import { alphaWeb } from "./config/alpha-web.ts";
import { requireAlphaWriteOrigin, sendAlphaIndex } from "./middlewares/alpha-web.middleware.ts";
import {
  handleNoteBodyError,
  noteRoute,
  skipNoteLog,
} from "./middlewares/note-privacy.middleware.ts";

// Creamos la aplicación Express.
const app = express();
// No interpretar cabeceras reenviadas hasta verificar el perímetro real.
app.set("trust proxy", false);

// ==============================
// MIDDLEWARES GLOBALES
// ==============================

// Configuramos las cabeceras de seguridad HTTP.
app.use(helmet());
app.use("/api/auth", (_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

// Permitimos peticiones desde nuestro frontend.
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    credentials: true,
  }),
);

// Registramos las peticiones HTTP en la consola.
app.use(morgan("dev", { skip: skipNoteLog }));
const sportPreviewPath = "/api/sport/v2/preview";
app.use(sportPreviewPath, (_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
app.use("/api", requireAlphaWriteOrigin);
if (isSportPreviewEnabled()) app.use(sportPreviewPath, sportPreviewRoutes);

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

if (alphaWeb) {
  // Una ruta API desconocida nunca debe devolver el documento de la SPA.
  app.use("/api", (_req, res) => res.sendStatus(404));
  app.use(express.static(alphaWeb.directory, { index: false, redirect: false }));
  app.get("/{*path}", sendAlphaIndex);
}

// Exportamos la aplicación Express.
export default app;
