import { Router } from "express";
import rateLimit from "express-rate-limit";
import * as authController from "../controllers/auth.controller.js";
import { requireCsrf } from "../middlewares/csrf.middleware.js";
import {
  validateLogin,
  validateRegister,
} from "../validators/auth.validator.js";
import { requireAuth } from "../middlewares/auth.middleware.ts";

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "Demasiados intentos. Inténtalo más tarde." },
});
const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    message: "Demasiados intentos de registro. Inténtalo más tarde.",
  },
});
router.post("/refresh", requireCsrf, authController.refresh);
router.post("/logout", requireCsrf, authController.logout);
router.post(
  "/register",
  registerLimiter,
  validateRegister,
  authController.register,
);
router.post("/login", authLimiter, validateLogin, authController.login);

// Consultamos la identidad del usuario autenticado.
router.get("/me", requireAuth, authController.me);

export default router;
