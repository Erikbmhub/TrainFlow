import express from "express";
import { rateLimit } from "express-rate-limit";
import { Worker } from "node:worker_threads";
import { isLoopbackHost } from "../config/sport-preview.js";
import { requireAuth } from "../middlewares/auth.middleware.ts";
import { requireCsrf } from "../middlewares/csrf.middleware.js";

const router = express.Router();
const fail = (res, status, code) => res.status(status).json({ code, diagnostics: [{ code }] });
const limiter = rateLimit({
  windowMs: 60_000, limit: 12, keyGenerator: () => "local-preview",
  standardHeaders: "draft-7", legacyHeaders: false,
  handler: (_req, res) => fail(res, 429, "PREVIEW_RATE_LIMITED"),
});
const isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const keysAllowed = (value, keys) => Object.keys(value).every((key) => keys.includes(key));
let busy = false;

function requireLocalOrigin(req, res, next) {
  const remote = req.socket.remoteAddress;
  const expected = process.env.FRONTEND_URL || "http://localhost:5173";
  if (!["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(remote)
    || req.get("origin") !== expected) return fail(res, 403, "PREVIEW_LOCAL_ORIGIN_REQUIRED");
  try {
    const origin = new URL(expected);
    const host = new URL(`http://${req.get("host")}`);
    if (origin.origin !== expected || !["http:", "https:"].includes(origin.protocol)
      || !isLoopbackHost(origin.hostname) || !isLoopbackHost(host.hostname)
      || host.host !== req.get("host")) return fail(res, 403, "PREVIEW_LOCAL_ORIGIN_REQUIRED");
  } catch {
    return fail(res, 403, "PREVIEW_LOCAL_ORIGIN_REQUIRED");
  }
  next();
}

router.post("/", requireLocalOrigin, requireAuth, requireCsrf, limiter,
  express.json({ limit: "4kb" }), async (req, res) => {
    if (!req.is("application/json")) return fail(res, 415, "PREVIEW_JSON_REQUIRED");
    const { body } = req;
    if (!isRecord(body) || !keysAllowed(body, ["objective", "level", "profile", "minutes", "sessions"])
      || typeof body.objective !== "string" || typeof body.level !== "string"
      || !Number.isInteger(body.minutes) || !Number.isInteger(body.sessions)
      || !isRecord(body.profile) || !keysAllowed(body.profile, ["kind", "emphasis"])
      || typeof body.profile.kind !== "string"
      || (Object.hasOwn(body.profile, "emphasis") && (!Array.isArray(body.profile.emphasis)
        || body.profile.emphasis.length > 14 || body.profile.emphasis.some((value) => typeof value !== "string")))) {
      return fail(res, 400, "INVALID_PREVIEW_PARAMETERS");
    }
    if (busy) {
      res.set("Retry-After", "1");
      return fail(res, 429, "PREVIEW_BUSY");
    }
    busy = true;
    let timer;
    try {
      const worker = new Worker(new URL("../services/sport-preview.worker.js", import.meta.url), { workerData: body, env: {} });
      let timedOut = false;
      timer = setTimeout(() => {
        timedOut = true;
        void worker.terminate();
      }, 5000);
      const result = await new Promise((resolve, reject) => {
        let response;
        worker.once("message", (value) => { response = value; });
        worker.once("error", () => { /* Close the slot only after exit. */ });
        worker.once("exit", (code) => {
          if (!timedOut && code === 0 && response) resolve(response);
          else reject(new Error("Preview worker exited"));
        });
      }).catch((error) => {
        if (timedOut) return { httpStatus: 503, body: { code: "PREVIEW_TIMEOUT", diagnostics: [{ code: "PREVIEW_TIMEOUT" }] } };
        throw error;
      });
      return res.status(result.httpStatus).json(result.body);
    } catch {
      return fail(res, 500, "PREVIEW_FAILED");
    } finally {
      clearTimeout(timer);
      busy = false;
    }
  });

router.use((error, _req, res, next) => {
  if (error.type === "entity.too.large") return fail(res, 413, "PREVIEW_BODY_TOO_LARGE");
  if (error.type === "entity.parse.failed") return fail(res, 400, "INVALID_PREVIEW_PARAMETERS");
  if (error.status === 415) return fail(res, 415, "PREVIEW_JSON_REQUIRED");
  return next(error);
});

export default router;
