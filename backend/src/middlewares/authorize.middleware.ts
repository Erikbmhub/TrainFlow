import type { Request, Response, NextFunction } from "express";
import type { UserRole } from "../types/auth.types.ts";

// Middleware de autorización por roles.
const requireRole = (...allowedRoles: UserRole[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    // Comprobamos que el usuario está autenticado.
    if (!req.user) {
      return res.status(401).json({
        message: "Autenticación requerida.",
      });
    }

    // Comprobamos que tiene un rol autorizado.
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: "No tienes permisos para realizar esta operación.",
      });
    }

    // Continuamos si el usuario tiene permisos.
    return next();
  };
};

export { requireRole };
