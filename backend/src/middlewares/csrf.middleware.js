import crypto from "node:crypto";
import { parseCookies } from "../utils/cookies.js";
import { matchesFamilyCsrf } from "../utils/family-csrf.ts";

const CSRF_COOKIE_NAME = "trainflow_csrf";

const requireCsrf = (req, res, next) => {
  const cookies = parseCookies(req.headers.cookie);
  const cookieToken = cookies[CSRF_COOKIE_NAME];
  const headerToken = req.get("x-csrf-token");

  // Comprobamos que ambos tokens existen y son cadenas.
  if (
    typeof cookieToken !== "string" ||
    typeof headerToken !== "string" ||
    !cookieToken ||
    !headerToken
  ) {
    return res.status(403).json({
      message: "Token CSRF no válido.",
    });
  }

  // Convertimos los tokens a bytes.
  const cookieBuffer = Buffer.from(cookieToken, "utf8");
  const headerBuffer = Buffer.from(headerToken, "utf8");

  // Comparamos la longitud en bytes y el contenido.
  if (
    cookieBuffer.length !== headerBuffer.length ||
    !crypto.timingSafeEqual(cookieBuffer, headerBuffer) ||
    (req.familyCsrfHash !== undefined && !matchesFamilyCsrf(req.familyCsrfHash, cookieToken))
  ) {
    return res.status(403).json({
      message: "Token CSRF no válido.",
    });
  }

  return next();
};

export { CSRF_COOKIE_NAME, requireCsrf };
