import type { BrowserContext, Request } from "@playwright/test";
import { BACKEND } from "./origins";

export const refreshUrl = `${BACKEND}/api/auth/refresh`;

export const isRefresh = (request: Request): boolean =>
  request.url() === refreshUrl && request.method() === "POST";

export function observeRefresh(context: BrowserContext) {
  const attempts = new Map<Request, {
    status?: number;
    completion?: "finished" | "interrupted";
  }>();

  context.on("request", (request) => {
    if (isRefresh(request)) attempts.set(request, {});
  });
  context.on("response", (response) => {
    const attempt = attempts.get(response.request());
    if (attempt) attempt.status = response.status();
  });
  context.on("requestfinished", (request) => {
    const attempt = attempts.get(request);
    if (attempt) attempt.completion = "finished";
  });
  context.on("requestfailed", (request) => {
    const attempt = attempts.get(request);
    if (attempt) attempt.completion = "interrupted";
  });

  return () => Array.from(attempts.values());
}
