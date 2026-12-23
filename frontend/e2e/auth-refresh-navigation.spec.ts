import { expect, test } from "@playwright/test";
import { BACKEND, FRONTEND } from "./origins";
import { observeRefresh, refreshUrl } from "./refresh-observer";

test.use({ serviceWorkers: "block" });
test.skip(process.env.TF023_E2E_LOCAL !== "1", "Requiere backend local y PostgreSQL TF-023 desechable");

test("TF-075 IV.3.A · navegar interrumpe la entrega de una renovación confirmada", async ({ page, context, playwright }) => {
  const identifier = process.env.E2E_USER_A;
  const password = process.env.E2E_PASSWORD_A;
  if (!identifier || !password) throw new Error("Faltan credenciales sintéticas de TF-023.");

  await context.route("**/*", (route) => {
    const origin = new URL(route.request().url()).origin;
    return origin === FRONTEND || origin === BACKEND ? route.continue() : route.abort();
  });
  const login = await context.request.post(`${BACKEND}/api/auth/login`, {
    data: { identifier, password },
  });
  expect(login.status()).toBe(200);
  const cookies = await context.cookies(BACKEND);
  const previous = cookies.find(({ name }) => name === "trainflow_refresh");
  const csrf = cookies.find(({ name }) => name === "trainflow_csrf");
  if (!previous || !csrf) throw new Error("Faltan las cookies sintéticas de renovación.");

  const attempts = observeRefresh(context);
  await context.clearCookies({ name: "trainflow_access" });
  // El servidor responde en un almacén independiente. Retenemos la entrega
  // al navegador sin cambiar el código del servidor ni instalar las cookies nuevas.
  const upstream = await playwright.request.newContext({ storageState: await context.storageState() });
  let upstreamStatus: number | undefined;
  await page.route(refreshUrl, async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    const response = await upstream.post(refreshUrl, {
      headers: { "x-csrf-token": csrf.value },
      maxRedirects: 0,
    });
    upstreamStatus = response.status();
  });

  try {
    await page.goto("/");
    await expect.poll(() => upstreamStatus).toBe(200);
    expect(attempts()).toEqual([{}]);
    await page.goto("about:blank");
    await expect.poll(attempts).toEqual([{ completion: "interrupted" }]);
    const remaining = await context.cookies(BACKEND);
    // Comparar en memoria y reportar solo el resultado booleano.
    expect(remaining.some(({ name, value }) => name === previous.name && value === previous.value)).toBe(true);
    expect(remaining.some(({ name }) => name === "trainflow_access")).toBe(false);
    await page.unroute(refreshUrl);

    await page.goto("/");
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.locator(".header__username")).toHaveCount(0);
    expect(attempts()).toEqual([
      { completion: "interrupted" },
      { status: 401, completion: "finished" },
    ]);
  } finally {
    await upstream.dispose();
  }
});
