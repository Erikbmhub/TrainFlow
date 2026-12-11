import * as authService from "../services/auth.service.js";
import { CSRF_COOKIE_NAME } from "../middlewares/csrf.middleware.js";

const cookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  maxAge: 15 * 60 * 1000,
  path: "/",
});

const refreshCookieOptions = () => ({ ...cookieOptions(), maxAge: authService.REFRESH_TOKEN_TTL_MS });
const csrfCookieOptions = () => ({ ...refreshCookieOptions(), httpOnly: false });

const setAuthCookie = (res, accessToken) => {
  res.cookie(authService.AUTH_COOKIE_NAME, accessToken, cookieOptions());
};

const setSessionCookies = (res, result) => {
  setAuthCookie(res, result.accessToken);
  res.cookie(authService.REFRESH_COOKIE_NAME, result.refreshToken, refreshCookieOptions());
  res.cookie(CSRF_COOKIE_NAME, result.csrfToken, csrfCookieOptions());
};
const metadata = (req) => ({ userAgent: req.get("user-agent"), ipAddress: req.ip });

const register = async (req, res) => {
  try {
    const result = await authService.register(req.body, metadata(req));
    setSessionCookies(res, result);

    return res.status(201).json({
      message: "Usuario registrado correctamente.",
      user: result.user,
    });
  } catch (error) {
    if (error.name === "SequelizeValidationError") {
      return res.status(400).json({
        message: "Los datos enviados no son válidos.",
      });
    }

    if (error.name === "SequelizeUniqueConstraintError") {
      return res.status(409).json({
        message: "El correo electrónico o nombre de usuario ya está registrado.",
      });
    }

    console.error(error);
    return res.status(500).json({ message: "No se pudo registrar el usuario." });
  }
};

const login = async (req, res) => {
  try {
    const result = await authService.login(req.body, metadata(req));
    setSessionCookies(res, result);

    return res.status(200).json({
      message: "Acceso correcto.",
      user: result.user,
    });
  } catch (error) {
    if (error.code === "INVALID_CREDENTIALS") {
      return res.status(401).json({ message: "Credenciales no válidas." });
    }

    console.error(error);
    return res.status(500).json({ message: "No se pudo iniciar sesión." });
  }
};

const refresh = async (req, res) => {
  try {
    const result = await authService.rotateSession(req.cookies?.[authService.REFRESH_COOKIE_NAME], metadata(req));
    setSessionCookies(res, result);
    return res.status(200).json({ message: "Sesión renovada.", user: result.user });
  } catch (error) {
    if (error.code === "INVALID_SESSION") return res.status(401).json({ message: "Sesión no válida." });
    console.error(error);
    return res.status(500).json({ message: "No se pudo renovar la sesión." });
  }
};

const logout = async (req, res) => {
  await authService.revokeSession(req.cookies?.[authService.REFRESH_COOKIE_NAME]);
  res.clearCookie(authService.AUTH_COOKIE_NAME, cookieOptions());
  res.clearCookie(authService.REFRESH_COOKIE_NAME, refreshCookieOptions());
  res.clearCookie(CSRF_COOKIE_NAME, csrfCookieOptions());
  return res.status(204).send();
};

export { login, logout, refresh, register };
