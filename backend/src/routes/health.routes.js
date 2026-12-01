// Importamos Express.
import express from "express";

// Importamos el controlador de health.
import { getHealth } from "../controllers/health.controller.js";

// Creamos una instancia del router.
const router = express.Router();

// Definimos la ruta GET.
router.get("/", getHealth);

// Exportamos el router.
export default router;