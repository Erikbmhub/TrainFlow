import { isIP } from "node:net";

// Activar solo tras verificar todas las rutas de entrada del servicio Render.
const renderClientIpEnabled =
  process.env.RENDER === "true" && process.env.AUTH_RENDER_CLIENT_IP === "true";

function normalizeIp(value) {
  if (typeof value !== "string" || value.includes("%")) return null;
  const version = isIP(value);
  if (version === 4) return value;
  if (version !== 6) return null;

  const canonical = new URL(`http://[${value}]/`).hostname.slice(1, -1);
  const mapped = /^::ffff:([0-9a-f]+):([0-9a-f]+)$/.exec(canonical);
  if (!mapped) return canonical;

  const high = Number.parseInt(mapped[1], 16);
  const low = Number.parseInt(mapped[2], 16);
  return [high >> 8, high & 255, low >> 8, low & 255].join(".");
}

function resolveAuthClientIp(req) {
  if (!renderClientIpEnabled) return req.ip;

  const values = [];
  for (let index = 0; index < req.rawHeaders.length; index += 2) {
    if (req.rawHeaders[index].toLowerCase() === "cf-connecting-ip") {
      values.push(req.rawHeaders[index + 1]);
    }
  }
  return values.length === 1 ? normalizeIp(values[0]) : null;
}

function requireAuthClientIp(req, res, next) {
  const address = resolveAuthClientIp(req);
  if (address === null) {
    return res.status(400).json({ message: "No se pudo identificar la conexión." });
  }
  req.authClientIp = address;
  return next();
}

function authQuotaKey(req) {
  const address = req.authClientIp;
  if (isIP(address) === 4) return address;

  const [left, right] = address.split("::");
  const leading = left ? left.split(":") : [];
  const trailing = right ? right.split(":") : [];
  const zeros = Array(8 - leading.length - trailing.length).fill("0");
  const prefix = [...leading, ...zeros, ...trailing].slice(0, 4);
  // /56 conserva tres grupos completos y el byte alto del cuarto.
  prefix[3] = (Number.parseInt(prefix[3], 16) & 0xff00).toString(16);
  return `${prefix.join(":")}::/56`;
}

export { authQuotaKey, renderClientIpEnabled, requireAuthClientIp, resolveAuthClientIp };
