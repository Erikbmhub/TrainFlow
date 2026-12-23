import { Router } from "express";
import rateLimit from "express-rate-limit";
import * as authController from "../controllers/auth.controller.js";
import { requireCsrf } from "../middlewares/csrf.middleware.js";
import {
  validateLogin,
  validateRegister,
} from "../validators/auth.validator.js";
import { requireAuth } from "../middlewares/auth.middleware.ts";
import {
  authQuotaKey,
  renderClientIpEnabled,
  requireAuthClientIp,
} from "../middlewares/auth-client-ip.middleware.js";

const router = Router();
const renderIpMiddleware = renderClientIpEnabled ? [requireAuthClientIp] : [];
const renderQuotaOptions = renderClientIpEnabled ? { keyGenerator: authQuotaKey } : {};

const authLimiter = rateLimit({
  ...renderQuotaOptions,
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "Demasiados intentos. Inténtalo más tarde." },
});
const registerLimiter = rateLimit({
  ...renderQuotaOptions,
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
  ...renderIpMiddleware,
  registerLimiter,
  validateRegister,
  authController.register,
);
router.post("/login", ...renderIpMiddleware, authLimiter, validateLogin, authController.login);

// Consultamos la identidad del usuario autenticado.
router.get("/me", requireAuth, authController.me);

export default router;
