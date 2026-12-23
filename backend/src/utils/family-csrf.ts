import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

export const createCsrfToken = (): string => randomBytes(32).toString("base64url");
export const hashCsrfToken = (token: string): string => createHash("sha256").update(token).digest("hex");

export function matchesFamilyCsrf(hash: unknown, token: unknown): boolean {
  if (typeof hash !== "string" || !/^[0-9a-f]{64}$/.test(hash) || typeof token !== "string" || !token) {
    return false;
  }
  return timingSafeEqual(Buffer.from(hash, "hex"), Buffer.from(hashCsrfToken(token), "hex"));
}
