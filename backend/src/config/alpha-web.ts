import { statSync } from "node:fs";
import { join, resolve } from "node:path";

function readAlphaWebConfig() {
  const configuredDirectory = process.env.ALPHA_WEB_DIR;
  if (!configuredDirectory) return null;

  const origin = process.env.FRONTEND_URL;
  const url = origin ? URL.parse(origin) : null;
  if (!url || url.protocol !== "https:" || url.origin !== origin) {
    throw new Error("La alfa requiere FRONTEND_URL con un origen HTTPS exacto.");
  }

  const directory = resolve(configuredDirectory);
  const index = join(directory, "index.html");
  if (!statSync(index, { throwIfNoEntry: false })?.isFile()) {
    throw new Error("ALPHA_WEB_DIR no contiene el index.html compilado.");
  }

  return { origin: url.origin, directory, index };
}

export const alphaWeb = readAlphaWebConfig();
