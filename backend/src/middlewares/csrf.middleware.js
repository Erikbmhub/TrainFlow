import crypto from "node:crypto";
import { parseCookies } from "../utils/cookies.js";

const CSRF_COOKIE_NAME = "trainflow_csrf";

const requireCsrf = (req, res, next) => {
  const cookies = parseCookies(req.headers.cookie);
  const cookieToken = cookies[CSRF_COOKIE_NAME];
  const headerToken = req.get("x-csrf-token");

  if (!cookieToken || !headerToken || cookieToken.length !== headerToken.length ||
      !crypto.timingSafeEqual(Buffer.from(cookieToken), Buffer.from(headerToken))) {
    return res.status(403).json({ message: "Token CSRF no válido." });
  }

  return next();
};

export { CSRF_COOKIE_NAME, requireCsrf };
