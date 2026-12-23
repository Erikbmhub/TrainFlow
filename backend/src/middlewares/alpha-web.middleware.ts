import type { RequestHandler } from "express";
import { extname } from "node:path";
import { alphaWeb } from "../config/alpha-web.ts";

const safeMethods = new Set(["GET", "HEAD", "OPTIONS"]);

export const requireAlphaWriteOrigin: RequestHandler = (req, res, next) => {
  if (alphaWeb && !safeMethods.has(req.method) && req.get("origin") !== alphaWeb.origin) {
    res.status(403).json({ message: "Origen no autorizado." });
    return;
  }
  next();
};

export const sendAlphaIndex: RequestHandler = (req, res, next) => {
  if (!alphaWeb || extname(req.path) || !req.accepts("html")) {
    next();
    return;
  }
  res.set("Cache-Control", "no-cache").sendFile(alphaWeb.index);
};
