import { expect, test, type Page } from "@playwright/test";
import { BACKEND, FRONTEND } from "./origins";

test.use({ serviceWorkers: "block" });
test.skip(process.env.TF023_E2E_LOCAL !== "1" || process.env.E4_REAL_PREVIEW !== "1",
  "Requiere los servidores aislados y PostgreSQL desechable del ensayo E.4.");

const preview = `${BACKEND}/api/sport/v2/preview`;
const selection = { objective: "cuerpo_griego", level: "intermediate", profile: { kind: "neutral" }, minutes: 60, sessions: 4 };

async function signIn(page: Page) {
  const identifier = process.env.E2E_USER_A;
  const password = process.env.E2E_PASSWORD_A;
  if (!identifier || !password) throw new Error("Faltan las credenciales sintéticas de E.4.");
  await page.goto("/login");
  await page.locator("#login-identifier").fill(identifier);
  await page.locator("#login-password").fill(password);
  await page.getByRole("button", { name: "Iniciar sesión", exact: true }).click();
  await expect(page).toHaveURL(`${FRONTEND}/`);
}

test.beforeEach(async ({ context }) => {
  // Solo bloquea destinos ajenos; no intercepta respuestas de la API local.
  await context.route("**/*", (route) => {
    const origin = new URL(route.request().url()).origin;
    return origin === FRONTEND || origin === BACKEND ? route.continue() : route.abort();
  });
});

test("E4 preview escritorio: seguridad HTTP y jornadas D.3 reales", async ({ page }, testInfo) => {
  const direct = (data = selection, headers: Record<string, string> = {}) =>
    page.request.post(preview, { data, headers: { Origin: FRONTEND, ...headers } });
  expect((await direct()).status()).toBe(401);
  await page.goto("/preview/v2");
  await expect(page).toHaveURL(/\/login$/);
  await signIn(page);
  expect((await direct()).status()).toBe(403);
  const cookie = (await page.context().cookies(FRONTEND)).find(({ name }) => name === "trainflow_csrf");
  expect(cookie).toBeDefined();
  const headers = { "x-csrf-token": cookie!.value };
  expect((await direct(selection, { ...headers, Origin: "http://localhost:5999" })).status()).toBe(403);
  const invalid = await direct({ ...selection, minutes: 45 }, headers);
  expect(invalid.status()).toBe(400);
  expect((await invalid.json()).diagnostics).toContainEqual({ code: "INVALID_WEEK_BUDGET" });

  await page.getByRole("link", { name: "Previsualizar microciclo V2" }).click();
  await expect(page.getByText("Demostración V2 · no es un plan operativo")).toBeVisible();
  const generated = page.waitForResponse((response) => response.url() === preview && response.request().method() === "POST");
  await page.getByRole("button", { name: "Generar previsualización" }).click();
  const response = await generated;
  expect(response.status()).toBe(200);
  expect(response.headers()["cache-control"]).toBe("no-store");
  expect(await response.json()).toMatchObject({
    status: "FEASIBLE", optimality: "PROVEN_OPTIMAL",
    operationallyAuthorized: false, persistableAsPlan: false,
    journeys: [2550, 1800, 2430, 1800].map((durationSeconds, index) => ({ id: `A${index + 1}`, durationSeconds })),
  });
  const journeys = page.getByRole("region", { name: "Jornadas" }).locator("details");
  await expect(journeys).toHaveCount(4);
  for (const [index, count] of [7, 4, 7, 4].entries()) {
    const journey = journeys.nth(index);
    await expect(journey.locator("summary")).toContainText(`A${index + 1}`);
    if (index) await journey.locator("summary").click();
    await expect(journey.locator("li").last()).toBeVisible();
    await expect(journey.locator("li")).toHaveCount(count);
  }
  await expect(journeys.first().getByText("2 × 6 reps").first()).toBeVisible();
  await expect(journeys.first().getByText(/RPE 7.*50 kg/)).toBeVisible();
  await expect(journeys.first().getByText("42 min 30 s estimados")).toBeVisible();
  await expect(journeys.first().getByText("Técnica · sin RPE ni carga prescritos")).toBeVisible();
  await expect(page.getByRole("button", { name: /Iniciar entrenamiento|Guardar plan/ })).toHaveCount(0);
  if (process.env.E4_CAPTURE === "1") {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: testInfo.outputPath("preview-desktop.png") });
  }
});

test("E4 preview móvil: lectura, combinación sin escenario y cuota agotada", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signIn(page);
  await page.getByRole("link", { name: "Previsualizar microciclo V2" }).click();
  const generate = page.getByRole("button", { name: "Generar previsualización" });
  await generate.click();
  const fourth = page.locator("details").filter({ has: page.locator("summary").filter({ hasText: "A4" }) });
  await fourth.locator("summary").click();
  await expect(fourth.getByText("Prensa de piernas")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  if (process.env.E4_CAPTURE === "1") await page.screenshot({ path: testInfo.outputPath("preview-mobile.png") });

  const form = page.locator("form");
  await form.getByLabel("Jornadas").selectOption("6");
  await generate.click();
  await expect(page.getByText("Aún no hay un escenario disponible para esta selección.")).toBeVisible();
  await expect(page.locator("summary")).toHaveCount(0);

  const cookie = (await page.context().cookies(FRONTEND)).find(({ name }) => name === "trainflow_csrf");
  expect(cookie).toBeDefined();
  // Malformed selections consume the real quota without starting another worker.
  const attempts = await Promise.all(Array.from({ length: 12 }, () => page.request.post(preview, {
    data: {}, headers: { Origin: FRONTEND, "x-csrf-token": cookie!.value },
  })));
  expect(attempts.some((response) => response.status() === 429)).toBe(true);
  await generate.click();
  await expect(page.getByRole("alert")).toContainText("demasiadas solicitudes");
  await expect(form.getByLabel("Jornadas")).toHaveValue("6");
});

test("E4 V1: se sigue creando y consultando el plan activo", async ({ page }) => {
  await signIn(page);
  const creating = page.waitForResponse((response) =>
    response.url() === `${BACKEND}/api/plans` && response.request().method() === "POST");
  await page.getByRole("button", { name: "Generar mi plan" }).click();
  const created = await creating;
  expect(created.status()).toBe(201);
  await expect(page).toHaveURL(/\/plan$/);
  const active = await page.request.get(`${BACKEND}/api/plans/active`);
  expect(active.status()).toBe(200);
  expect(await active.json()).toMatchObject({ status: "active", days_per_cycle: 3, session_minutes: 60 });
});
