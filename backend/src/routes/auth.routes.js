import { Router } from "express";
import rateLimit from "express-rate-limit";
import * as authController from "../controllers/auth.controller.js";
import { requireCsrf } from "../middlewares/csrf.middleware.js";
import {
  validateLogin,
  validateRegister,
  validateRequest,
} from "../validators/auth.validator.js";

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "Demasiados intentos. Inténtalo más tarde." },
});

router.post(
  "/refresh",
  requireCsrf,
  authController.refresh,
);
router.post(
  "/logout",
  requireCsrf,
  authController.logout,
);
router.post(
  "/register",
  validateRegister,
  validateRequest,
  authController.register,
);
router.post(
  "/login",
  authLimiter,
  validateLogin,
  validateRequest,
  authController.login,
);

export default router;
