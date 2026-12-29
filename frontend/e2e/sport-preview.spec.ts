import { expect, test } from "@playwright/test";
import { FRONTEND } from "./origins";

test.skip(process.env.VITE_SPORT_V2_PREVIEW_LOCAL !== "1", "Requiere la previsualización V2 local habilitada.");
test.use({ serviceWorkers: "block" });

test("E.3: exige autenticación incluso entrando por URL", async ({ page }) => {
  await page.route("**/api/auth/**", (route) => route.fulfill({ status: 401, json: {} }));
  await page.goto("/preview/v2");
  await expect(page).toHaveURL(/\/login$/);
});

test("E.3: genera una vista de solo lectura y diferencia ausencia de escenario y error", async ({ page }) => {
  let release!: () => void;
  const pending = new Promise<void>((resolve) => { release = resolve; });
  let mode = "FEASIBLE";
  const writes: string[] = [];
  await page.context().addCookies([{ url: FRONTEND, name: "trainflow_csrf", value: "preview-demo" }]);
  await page.route("**/*", async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (!path.startsWith("/api/")) return route.continue();
    if (path === "/api/auth/me") return route.fulfill({ json: { user: {
      id: "11111111-1111-4111-8111-111111111111",
      username: "Demo", role: "user", subscription_type: "free",
    } } });
    if (request.method() === "GET" && path === "/api/plans/active") return route.fulfill({ json: null });
    if (request.method() !== "GET") writes.push(`${request.method()} ${path}`);
    if (path !== "/api/sport/v2/preview" || request.method() !== "POST") return route.abort();
    expect(await request.headerValue("x-csrf-token")).toBe("preview-demo");
    const selection = request.postDataJSON();
    if (mode === "FAILED") {
      return route.fulfill({ status: 503, json: { code: "PREVIEW_TIMEOUT", diagnostics: [{ code: "PREVIEW_TIMEOUT" }] } });
    }
    if (mode === "SCENARIO_UNAVAILABLE") {
      expect(selection.sessions).toBe(6);
      return route.fulfill({ json: { status: mode, selection: { ...selection, phase: "habitual" },
        operationallyAuthorized: false, persistableAsPlan: false, diagnostics: [{ code: "NO_COMPATIBLE_SCENARIO" }] } });
    }
    expect(selection).toEqual({ objective: "cuerpo_griego", level: "intermediate", profile: { kind: "neutral" }, minutes: 60, sessions: 4 });
    await pending;
    return route.fulfill({ json: {
      status: mode, selection: { ...selection, phase: "habitual", profile: { kind: "neutral", emphasis: [] } },
      operationallyAuthorized: false, persistableAsPlan: false, scenarioVersion: "fixture:d3:v1",
      optimality: "PROVEN_OPTIMAL", diagnostics: [],
      journeys: [2550, 1800, 2430, 1800].map((durationSeconds, index) => ({
        id: `A${index + 1}`, durationSeconds,
        exercises: [{
          name: index === 3 ? "Prensa de piernas" : "Press de banca con barra", method: "resistance",
          sets: 2, workSecondsPerSet: [30, 30], restSeconds: 120, repetitions: { min: 10, max: 10 },
          load: { unit: "kg", value: 45, basis: "external_total" }, targetRpe: { scale: "rir_rpe", value: 7 },
        }, { name: "Press Pallof", method: "technical", sets: 2, workSecondsPerSet: [30, 30], restSeconds: 75 }],
      })),
    } });
  });

  await page.goto("/");
  await page.getByRole("link", { name: "Previsualizar microciclo V2" }).click();
  await expect(page).toHaveURL(/\/preview\/v2$/);
  const form = page.locator("form");
  await form.evaluate((element: HTMLFormElement) => {
    element.requestSubmit();
    element.requestSubmit();
  });
  await expect(page.getByRole("status").filter({ hasText: /previsualiz|generando/i })).toBeVisible();
  release();
  await expect(page.getByText("Press de banca con barra").first()).toBeVisible();
  await page.locator("summary").filter({ hasText: /A4/ }).click();
  await expect(page.getByText("Prensa de piernas")).toBeVisible();
  await expect(page.getByRole("button", { name: /Iniciar entrenamiento|Guardar plan/ })).toHaveCount(0);
  expect(writes).toEqual(["POST /api/sport/v2/preview"]);

  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  mode = "SCENARIO_UNAVAILABLE";
  await form.getByLabel("Jornadas").selectOption("6");
  await page.getByRole("button", { name: "Generar previsualización" }).click();
  await expect(page.getByText(/no hay.*escenario|escenario.*no disponible/i).first()).toBeVisible();
  await expect(page.locator("summary")).toHaveCount(0);
  mode = "FAILED";
  await page.getByRole("button", { name: "Generar previsualización" }).click();
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(form.getByLabel("Jornadas")).toHaveValue("6");
  expect(writes).toEqual(Array(3).fill("POST /api/sport/v2/preview"));
});
