import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { Op, col } from "sequelize";

import { User, UserSession } from "../models/associations.js";
import { AUTH_COOKIE_NAME, getJwtSecret } from "../services/auth.service.js";
import { parseCookies } from "../utils/cookies.js";

// Validamos el formato de los identificadores UUID.
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Middleware de autenticación.
const requireAuth = async (req: Request, res: Response, next: NextFunction) => {
  // 1. Recuperamos el token de acceso.
  const cookies: Record<string, string | undefined> = parseCookies(
    req.headers.cookie,
  );
  const accessToken = cookies[AUTH_COOKIE_NAME];

  if (!accessToken) {
    return res.status(401).json({
      message: "Autenticación requerida.",
    });
  }

  try {
    // 2. Verificamos la firma y las propiedades del JWT.
    const payload = jwt.verify(accessToken, getJwtSecret(), {
      algorithms: ["HS256"],
      issuer: "trainflow-api",
      audience: "trainflow-web",
    });

    // 3. Validamos la identidad y la sesión.
    if (
      typeof payload === "string" ||
      typeof payload.sub !== "string" ||
      typeof payload.sid !== "string" ||
      typeof payload.exp !== "number" ||
      !UUID_REGEX.test(payload.sub) ||
      !UUID_REGEX.test(payload.sid)
    ) {
      return res.status(401).json({
        message: "Token de acceso no válido.",
      });
    }

    // 4. La generación y su familia deben seguir activas y pertenecer al titular.
    const session = await UserSession.findOne({
      attributes: ["id", "csrf_bound", [col("family.csrf_token_hash"), "csrfFamilyHash"]],
      include: [{
        association: "family",
        required: true,
        attributes: [],
        where: { user_id: payload.sub, revoked_at: null },
      }],
      where: {
        id: payload.sid,
        user_id: payload.sub,
        revoked_at: null,
        expires_at: {
          [Op.gt]: new Date(),
        },
      },
    });

    if (!session) {
      return res.status(401).json({
        message: "Sesión no válida.",
      });
    }

    // 5. Recuperamos el estado actual del usuario.
    const user = await User.findByPk(payload.sub);

    if (!user || user.get("is_active") !== true) {
      return res.status(401).json({
        message: "Usuario no disponible.",
      });
    }

    // Recuperamos los atributos de Sequelize.
    const userId: unknown = user.get("id");
    const username: unknown = user.get("username");
    const role: unknown = user.get("role");
    const subscriptionType: unknown = user.get("subscription_type");
    const sessionId: unknown = session.get("id");
    const csrfFamilyHash: unknown = session.get("csrfFamilyHash");

    // 6. Validamos los tipos y permisos.
    if (
      typeof userId !== "string" ||
      typeof username !== "string" ||
      typeof sessionId !== "string"
    ) {
      return res.status(500).json({
        message: "Error al verificar la identidad del usuario.",
      });
    }

    if (
      (role !== "user" && role !== "admin") ||
      (subscriptionType !== "free" && subscriptionType !== "premium")
    ) {
      return res.status(403).json({
        message: "Permisos no válidos.",
      });
    }

    // Comprobamos la identidad esperada por el cliente.
    // Esta cabecera no concede permisos ni sustituye al JWT.
    const expectedUserId = req.headers["x-expected-user-id"];

    if (
      expectedUserId !== undefined &&
      expectedUserId !== userId
    ) {
      return res.status(409).json({
        code: "SESSION_IDENTITY_CHANGED",
        message: "La identidad de la sesión ha cambiado.",
      });
    }

    // 7. Incorporamos la identidad verificada a la petición.
    req.user = {
      id: userId,
      username,
      role,
      subscription_type: subscriptionType,
      sessionId,
    };
    // El resumen es contexto interno de la petición, no parte de la identidad pública.
    if (typeof csrfFamilyHash === "string" || session.get("csrf_bound") === true) {
      req.familyCsrfHash = typeof csrfFamilyHash === "string" ? csrfFamilyHash : null;
    }
  } catch (error) {
    // Los tokens inválidos o expirados no permiten el acceso.
    if (error instanceof jwt.JsonWebTokenError) {
      return res.status(401).json({
        message: "Token de acceso no válido o expirado.",
      });
    }

    // Los errores inesperados se tratan como errores internos.
    console.error("Error interno de autenticación.");

    return res.status(500).json({
      message: "No se pudo verificar la autenticación.",
    });
  }

  // 8. Continuamos hacia el siguiente middleware o controlador.
  return next();
};

export { requireAuth };
