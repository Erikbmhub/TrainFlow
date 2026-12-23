import * as authService from "../services/auth.service.js";
import { CSRF_COOKIE_NAME } from "../middlewares/csrf.middleware.js";
import { alphaWeb } from "../config/alpha-web.ts";
import { resolveAuthClientIp } from "../middlewares/auth-client-ip.middleware.js";

// Opciones comunes de seguridad de las cookies.
const baseCookieOptions = () => ({
  httpOnly: true,
  secure: alphaWeb !== null || process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
});

// Cookie de acceso: 15 minutos.
const cookieOptions = () => ({
  ...baseCookieOptions(),
  maxAge: 15 * 60 * 1000,
});

// Cookie de renovación: 7 días.
const refreshCookieOptions = () => ({
  ...baseCookieOptions(),
  maxAge: authService.REFRESH_TOKEN_TTL_MS,
});

// Cookie CSRF accesible desde el cliente.
const csrfCookieOptions = () => ({
  ...refreshCookieOptions(),
  httpOnly: false,
});

// Establecemos la cookie de acceso.
const setAuthCookie = (res, accessToken) => {
  res.cookie(authService.AUTH_COOKIE_NAME, accessToken, cookieOptions());
};

// Establecemos las tres cookies de sesión.
const setSessionCookies = (res, result) => {
  setAuthCookie(res, result.accessToken);

  res.cookie(
    authService.REFRESH_COOKIE_NAME,
    result.refreshToken,
    refreshCookieOptions(),
  );

  res.cookie(CSRF_COOKIE_NAME, result.csrfToken, csrfCookieOptions());
};

// Eliminamos las cookies sin reutilizar maxAge.
const clearSessionCookies = (res) => {
  res.clearCookie(authService.AUTH_COOKIE_NAME, baseCookieOptions());

  res.clearCookie(authService.REFRESH_COOKIE_NAME, baseCookieOptions());

  res.clearCookie(CSRF_COOKIE_NAME, {
    ...baseCookieOptions(),
    httpOnly: false,
  });
};

// Recuperamos los metadatos de la petición.
const metadata = (req) => ({
  userAgent: req.get("user-agent"),
  ipAddress: req.authClientIp ?? resolveAuthClientIp(req),
});

// Registramos un nuevo usuario.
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
        message:
          "El correo electrónico o nombre de usuario ya está registrado.",
      });
    }

    console.error("[AUTH] Error interno durante el registro.");

    return res.status(500).json({
      message: "No se pudo registrar el usuario.",
    });
  }
};

// Iniciamos sesión.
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
      return res.status(401).json({
        message: "Credenciales no válidas.",
      });
    }

    console.error("[AUTH] Error interno durante el login.");

    return res.status(500).json({
      message: "No se pudo iniciar sesión.",
    });
  }
};

// Renovamos la sesión.
const refresh = async (req, res) => {
  try {
    const result = await authService.rotateSession(
      req.cookies?.[authService.REFRESH_COOKIE_NAME],
      metadata(req),
      req.headers["x-expected-user-id"],
      req.get("x-csrf-token"),
    );

    setSessionCookies(res, result);

    return res.status(200).json({
      message: "Sesión renovada.",
      user: result.user,
    });
  } catch (error) {
    if (error.code === "SESSION_IDENTITY_CHANGED") {
      return res.status(409).json({
        code: "SESSION_IDENTITY_CHANGED",
        message: "La identidad de la sesión ha cambiado.",
      });
    }

    if (error.code === "INVALID_CSRF") {
      return res.status(403).json({ message: error.message });
    }

    if (error.code === "INVALID_SESSION") {
      return res.status(401).json({
        message: "Sesión no válida.",
      });
    }

    console.error("[AUTH] Error interno durante la renovación.");

    return res.status(500).json({
      message: "No se pudo renovar la sesión.",
    });
  }
};

// Revocamos la sesión y eliminamos las cookies.
const logout = async (req, res) => {
  try {
    await authService.revokeSession(
      req.cookies?.[authService.REFRESH_COOKIE_NAME],
      req.headers["x-expected-user-id"],
      req.get("x-csrf-token"),
    );

    clearSessionCookies(res);

    return res.status(204).send();
  } catch (error) {
    if (error.code === "SESSION_IDENTITY_CHANGED") {
      return res.status(409).json({
        code: "SESSION_IDENTITY_CHANGED",
        message: "La identidad de la sesión ha cambiado.",
      });
    }

    if (error.code === "INVALID_CSRF") {
      return res.status(403).json({ message: error.message });
    }

    console.error("[AUTH] Error interno durante el logout.");

    return res.status(500).json({
      message: "No se pudo cerrar la sesión.",
    });
  }
};

// Devolvemos la identidad del usuario autenticado.
const me = (req, res) => {
  const { id, username, role, subscription_type } = req.user;
  return res.status(200).json({ user: { id, username, role, subscription_type } });
};

export { login, logout, refresh, register, me };
