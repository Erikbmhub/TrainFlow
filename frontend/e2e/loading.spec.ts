import { FRONTEND } from "./origins";
import { test, expect, type Page } from "@playwright/test";

test.use({ serviceWorkers: "block" });

const resourceUuid = (value: number) =>
  `00000000-0000-4000-8000-${String(value).padStart(12, "0")}`;
const planId = resourceUuid(1);
const secondPlanId = resourceUuid(2);
const workoutId = resourceUuid(10);
const secondWorkoutId = resourceUuid(20);
const workoutExerciseId = resourceUuid(11);
const secondWorkoutExerciseId = resourceUuid(12);
const exerciseHistoryId = resourceUuid(501);

const plan = {
  id: planId, name: "Fuerza A", days_per_cycle: 3, session_minutes: 60, workouts: [],
};
const progressDay = { id: workoutId, name: "Día 1", dayNumber: 1, totalExercises: 0, progress: 0, isCompleted: false, advanced: false };
const planProgress = (overrides: Record<string, unknown> = {}) => ({
  planId, daysPerCycle: 3, currentCycle: 1, nextDay: 1, days: [progressDay],
  lastAdvancedAt: null, completedDays: 0, advancedDays: 0, lastCompletedAt: null,
  progress: 0, nextWorkout: progressDay, activeSession: null, ...overrides,
});

// Solo se retiene la respuesta simulada, sin temporizadores en la aplicación.
function gate() {
  let release!: () => void;
  const wait = new Promise<void>((resolve) => { release = resolve; });
  return { wait, release };
}

async function mockApi(page: Page, active = true) {
  const api = {
    active,
    paused: false,
    writes: [] as string[],
    hold: null as ReturnType<typeof gate> | null,
    fail: "",
  };

  await page.context().addCookies([{
    url: FRONTEND, name: "trainflow_csrf", value: "simulated",
  }]);

  // Ninguna solicitud de datos llega al backend, incluso si cambia la URL base.
  await page.route("**/*", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (!["xhr", "fetch"].includes(request.resourceType()) &&
        request.method() === "GET" && !url.pathname.startsWith("/api/")) {
      return route.continue();
    }

    const key = request.method() + " " + url.pathname;
    const respond = (json: unknown, status = 200) => route.fulfill({ json, status });
    if (key === "GET /api/auth/me") {
      return respond({ user: {
        id: "11111111-1111-4111-8111-111111111111",
        username: "Demo", role: "user", subscription_type: "free",
      } });
    }

    const write = key === "POST /api/plans" || key === `PATCH /api/plans/${planId}/status`;
    if (write) api.writes.push(request.postDataJSON().status ?? "create");
    if (api.hold) await api.hold.wait;
    if (key === api.fail) return respond({ message: "Fallo simulado" }, 500);

    switch (key) {
      case "GET /api/plans/active":
        return respond(api.active ? plan : null);
      case "GET /api/plans":
        return respond(api.paused ? [
          { ...plan, status: "paused" },
          { ...plan, id: secondPlanId, name: "Fuerza B", status: "paused" },
        ] : []);
      case `GET /api/plans/${planId}`:
        return respond(plan);
      case `GET /api/plans/${planId}/progress`:
        return respond(planProgress());
      case "POST /api/plans":
        api.active = true;
        return respond(plan, 201);
      case `PATCH /api/plans/${planId}/status`:
        api.active = request.postDataJSON().status === "active";
        api.paused = !api.active;
        return respond({ ...plan, status: request.postDataJSON().status });
      default:
        return route.abort();
    }
  });
  return api;
}

const button = (page: Page, name: string) => page.getByRole("button", { name });
const indicator = (page: Page, text: string) => page.getByRole("status").filter({ hasText: text });

test("LOAD-01: Home consulta el plan activo y recupera un error", async ({ page }) => {
  const api = await mockApi(page);
  api.hold = gate();
  api.fail = "GET /api/plans/active";
  await page.goto("/");
  await expect(indicator(page, "Consultando tu plan")).toBeVisible();
  await expect(button(page, "Generar mi plan")).toHaveCount(0);
  api.hold.release();
  await expect(page.getByRole("alert")).toContainText("Fallo simulado");
  api.fail = "";
  await button(page, "Reintentar consulta").click();
  await expect(page.getByText(plan.name)).toBeVisible();
  await expect(indicator(page, "Consultando")).toHaveCount(0);
});

test("LOAD-02: dos envíos generan un único plan", async ({ page }) => {
  const api = await mockApi(page, false);
  await page.goto("/");
  await expect(button(page, "Generar mi plan")).toBeEnabled();
  api.hold = gate();
  await page.locator("form").evaluate((form: HTMLFormElement) => {
    form.requestSubmit();
    form.requestSubmit();
  });
  await expect(indicator(page, "Generando plan")).toBeVisible();
  await expect(button(page, "Generando plan")).toBeDisabled();
  api.hold.release();
  await expect(button(page, "Pausar plan")).toBeVisible();
  expect(api.writes).toEqual(["create"]);
});

test("LOAD-03: fallo de generación conserva opciones y permite corregir", async ({ page }) => {
  const api = await mockApi(page, false);
  api.fail = "POST /api/plans";
  await page.goto("/");
  await page.getByText("4 días", { exact: true }).click();
  await button(page, "Generar mi plan").click();
  await expect(page.getByRole("alert")).toContainText("Fallo simulado");
  await expect(page.getByLabel("4 días")).toBeChecked();
  await expect(button(page, "Generar mi plan")).toBeEnabled();
  expect(api.writes).toEqual(["create"]);

  // Una respuesta tardía no debe sacar al usuario de la vista que eligió.
  api.fail = "";
  api.hold = gate();
  await button(page, "Generar mi plan").click();
  await expect.poll(() => api.writes.length).toBe(2);
  await page.getByRole("link", { name: "Historial" }).click();
  await expect(page).toHaveURL(/\/history$/);
  const completed = page.waitForResponse(response => response.request().method() === "POST");
  api.hold.release();
  await (await completed).finished();
  await expect(page.getByText("Cargando historial...")).toHaveCount(0);
  await expect(page).toHaveURL(/\/history$/);
});

test("LOAD-04: consulta en móvil, movimiento reducido y plan vacío", async ({ page }) => {
  const api = await mockApi(page, false);
  api.hold = gate();
  await page.setViewportSize({ width: 360, height: 800 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/plan");
  await expect(indicator(page, "Consultando tu plan")).toBeVisible();
  await button(page, "Modo oscuro").click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator(".loading-indicator__ring")).toHaveCSS("animation-name", "none");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  api.hold.release();
  await expect(page.getByText("No tienes un plan activo")).toBeVisible();
  await expect(page.getByRole("link", { name: "Crear un plan" })).toBeVisible();
});

test("LOAD-05: pausa y reanudación indican la acción seleccionada", async ({ page }) => {
  const api = await mockApi(page);
  page.on("dialog", dialog => dialog.accept());
  await page.goto("/plan");
  await expect(button(page, "Pausar plan")).toBeEnabled();
  api.hold = gate();
  await button(page, "Pausar plan").click();
  await expect(indicator(page, "Pausando plan")).toBeVisible();
  await expect(button(page, "Pausando plan")).toBeDisabled();
  api.hold.release();
  await expect(button(page, "Reanudar plan")).toHaveCount(2);
  api.hold = gate();
  await button(page, "Reanudar plan").first().click();
  await expect(indicator(page, "Reanudando plan")).toBeVisible();
  await expect(button(page, "Reanudar plan")).toBeDisabled();
  api.hold.release();
  await expect(button(page, "Pausar plan")).toBeEnabled();
  expect(api.writes).toEqual(["paused", "active"]);
});

test("LOAD-06: tras escrituras confirmadas solo se reintentan lecturas", async ({ page }) => {
  const api = await mockApi(page, false);
  page.on("dialog", dialog => dialog.accept());
  await page.goto("/");
  await expect(button(page, "Generar mi plan")).toBeVisible();
  for (const [action, fail, confirmation] of [
    ["Generar mi plan", "GET /api/plans/active", "Plan generado."],
    ["Pausar plan", "GET /api/plans", "Plan pausado."],
    ["Reanudar plan", `GET /api/plans/${planId}/progress`, "Plan reanudado."],
  ]) {
    api.fail = fail;
    await button(page, action).first().click();
    await expect(page.getByRole("alert")).toContainText(confirmation);
    await expect(button(page, action)).toHaveCount(0);
    api.fail = "";
    await button(page, "Reintentar consulta").click();
    await expect(button(page, action === "Pausar plan" ? "Reanudar plan" : "Pausar plan").first()).toBeEnabled();
  }
  expect(api.writes).toEqual(["create", "paused", "active"]);
});

const historyPath = `/api/workouts/${workoutId}/references`;
const setsPath = `/api/workout-exercises/${workoutExerciseId}/sets`;
const sessionUuid = "22222222-2222-4222-8222-222222222222";

async function mockWorkout(page: Page, images: string[] = []) {
  await mockApi(page);
  const api = {
    requests: [] as string[],
    writes: [] as { set_number: number; session_uuid: string }[],
    holds: new Map<string, ReturnType<typeof gate>>(),
    failures: new Set<string>(),
    started: true,
  };
  const execution = (executionWorkoutId: string, uuid = sessionUuid) => ({
    workoutId: executionWorkoutId, sessionUuid: uuid, workoutSessionId: resourceUuid(900), version: "1",
    cycleNumber: 1, dayNumber: 1, canWrite: true, status: "active", startedAt: "2026-12-17T10:00:00Z",
    finishedAt: null, discardedAt: null, firstPerformedAt: null, lastPerformedAt: null,
    isFinished: false, isCompleted: false, advanced: false, advanceReason: "none", notes: [],
    completedExercises: [], registeredSets: [], totalExercises: 2, pendingPlannedSets: 2,
    pendingExercises: [workoutExerciseId, secondWorkoutExerciseId], registeredSetCount: 0, progress: 0,
  });
  await page.route(/\/api\/(workouts|workout-sessions|exercises|workout-exercises)\//, async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    api.requests.push(path);
    const post = path === setsPath && request.method() === "POST";
    if (post) api.writes.push(request.postDataJSON());
    const hold = api.holds.get(path);
    if (hold) await hold.wait;
    if (api.failures.has(path)) {
      return route.fulfill({ status: 500, json: {
        message: post ? "Serie no guardada" : "Consulta fallida",
      } });
    }
    if (path.endsWith("/sessions")) {
      return route.fulfill({ status: 201, json: execution(workoutId, request.postDataJSON().session_uuid) });
    }
    if (path === `/api/workout-sessions/${resourceUuid(900)}`) {
      return route.fulfill({ json: execution(workoutId) });
    }
    if (post) {
      const exerciseHistory = { id: exerciseHistoryId, workout_exercise_id: workoutExerciseId, ...request.postDataJSON() };
      return route.fulfill({ status: 201, json: {
        exerciseHistory, session: { ...execution(workoutId), version: "2", completedExercises: [workoutExerciseId],
          registeredSets: [exerciseHistory], registeredSetCount: 1, pendingExercises: [secondWorkoutExerciseId], progress: 50 },
      } });
    }
    if (path.endsWith("/progress")) {
      return route.fulfill({ json: { activeSession: api.started ? execution(path.includes(secondWorkoutId) ? secondWorkoutId : workoutId) : null } });
    }
    if (path.endsWith("/references")) {
      const reference = {
        setsFinishedAt: "2026-12-10T12:00:00Z", comment: null, commentFinishedAt: null,
        sets: [{ set_number: 1, additional: false, weight_kg: 35, reps: 8, rpe: 7 }],
      };
      const entries = Array.from({ length: Math.max(2, images.length) - 1 }, (_, i) => [resourceUuid(102 + i), reference]);
      return route.fulfill({ json: Object.fromEntries(entries) });
    }
    const id = path.includes(secondWorkoutId) ? 2 : 1;
    return route.fulfill({ json: {
      id: path.includes(secondWorkoutId) ? secondWorkoutId : workoutId, name: "Entrenamiento " + id, day_number: 1, estimated_minutes: 60,
      plan: { status: "active" },
      workoutExercises: ["Sentadilla", "Remo", "Press", "Curl"].slice(0, Math.max(2, images.length)).map((name, index) => ({
        id: resourceUuid(11 + index), exercise_order: index + 1, block_type: "main", sets: 1, reps: 8,
        exercise: {
          id: resourceUuid(101 + index), name, tracking_type: "weight_reps",
          image_url: images[index], description: "Descripción de " + name,
        },
      })),
    } });
  });
  return api;
}

const firstCard = (page: Page) => page.locator(".exercise-card").first();
async function fillSet(page: Page) {
  const card = firstCard(page);
  await card.getByLabel("Peso (kg)").fill("45");
  await card.getByLabel("Repeticiones").fill("8");
  await card.getByLabel("RPE real").fill("7");
}

test("LOAD-07: espera al progreso y descarta la consulta del entrenamiento anterior", async ({ page }) => {
  const api = await mockWorkout(page);
  const progress = `/api/workouts/${workoutId}/progress`;
  const hold = gate();
  api.holds.set(progress, hold);
  await page.goto(`/workouts/${workoutId}`);
  await expect(indicator(page, "Consultando entrenamiento")).toBeVisible();
  await expect.poll(() => api.requests.includes(progress)).toBe(true);
  await expect(page.locator(".exercise-card")).toHaveCount(0);

  // Cambiamos el parámetro de la ruta sin recargar la aplicación.
  api.failures.add(`/api/workouts/${secondWorkoutId}/progress`);
  await page.evaluate((nextWorkoutId) => {
    history.pushState({}, "", `/workouts/${nextWorkoutId}`);
    window.dispatchEvent(new PopStateEvent("popstate"));
  }, secondWorkoutId);
  await expect(page.getByRole("alert")).toContainText("Consulta fallida");
  api.failures.clear();
  await button(page, "Reintentar consulta").click();
  await expect(page.getByText("Entrenamiento 2", { exact: true })).toBeVisible();
  const old = page.waitForResponse(response => response.url().endsWith(progress));
  hold.release();
  await (await old).finished();
  await fillSet(page);
  await expect(page.getByText("Entrenamiento 2", { exact: true })).toBeVisible();
  await expect(page.getByText("0% completado", { exact: true })).toBeVisible();
});

test("LOAD-08: el historial agrupado se recupera sin bloquear los registros", async ({ page }) => {
  const api = await mockWorkout(page);
  api.started = false;
  const hold = gate();
  api.holds.set(historyPath, hold);
  api.failures.add(historyPath);
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto(`/workouts/${workoutId}`);
  await expect(indicator(page, "Consultando historial")).toHaveCount(1);
  await expect(page.locator(".exercise-card")).toHaveCount(2);
  await button(page, "Modo oscuro").click();
  const before = api.requests.filter(path => path === historyPath).length;
  expect(before).toBe(1);
  await button(page, "Iniciar entrenamiento").click();
  await fillSet(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(api.requests.filter(path => path === historyPath)).toHaveLength(before);
  hold.release();
  await expect(page.getByText("No se pudo consultar el historial anterior.")).toBeVisible();
  api.failures.clear();
  await button(page, "Reintentar historial").click();
  await page.getByText("Último entrenamiento").first().click();
  await page.getByText("Último entrenamiento").last().click();
  await expect(page.getByText("Todavía no tienes registros anteriores.")).toBeVisible();
  await expect(page.getByText("35 kg")).toBeVisible();
  await expect(firstCard(page).getByLabel("Peso (kg)")).toHaveValue("45");
  expect(api.requests.filter(path => path === historyPath)).toHaveLength(before + 1);
});

test("LOAD-09: dos envíos, una serie y progreso confirmado del 50 %", async ({ page }) => {
  const api = await mockWorkout(page);
  const hold = gate();
  api.holds.set(setsPath, hold);
  await page.goto(`/workouts/${workoutId}`);
  await fillSet(page);
  const card = firstCard(page);
  await card.locator("form").evaluate((form: HTMLFormElement) => {
    form.requestSubmit();
    form.requestSubmit();
  });
  await expect(indicator(page, "Guardando serie")).toBeVisible();
  await expect(button(page, "Guardando serie")).toBeDisabled();
  await expect(card.getByLabel("Peso (kg)")).toBeDisabled();
  await expect(button(page, "Guardar serie")).toBeEnabled();
  await expect(page.getByText("0% completado", { exact: true })).toBeVisible();
  hold.release();
  await expect(card.getByText("Ejercicio completado.")).toBeVisible();
  await expect(page.getByText("50% completado")).toBeVisible();
  await expect(button(page, "Finalizar entrenamiento")).toBeEnabled();
  expect(api.writes).toEqual([{ session_uuid: sessionUuid, set_number: 1, weight_kg: 45, reps: 8, rpe: 7 }]);
});

test("LOAD-10: conserva valores tras error y recupera el historial sin repetir el POST", async ({ page }) => {
  const api = await mockWorkout(page);
  api.failures.add(setsPath);
  api.failures.add(historyPath);
  await page.goto(`/workouts/${workoutId}`);
  await fillSet(page);
  const card = firstCard(page);
  const save = card.getByRole("button", { name: "Guardar serie" });
  await save.click();
  await expect(card.getByText("Serie no guardada")).toBeVisible();
  await expect(card.getByLabel("Peso (kg)")).toHaveValue("45");
  await expect(card.getByLabel("Repeticiones")).toHaveValue("8");
  await expect(card.getByLabel("RPE real")).toHaveValue("7");
  await expect(page.getByText("0% completado", { exact: true })).toBeVisible();
  expect(api.writes).toHaveLength(1);
  api.failures.delete(setsPath);
  await save.click();
  await expect(page.getByText("50% completado")).toBeVisible();
  await expect(card.getByText("Serie no guardada")).toHaveCount(0);

  // Fallo de lectura después del guardado confirmado, seguido de recuperación.
  await button(page, "Reintentar historial").click();
  await expect(page.getByText("No se pudo consultar el historial anterior.")).toBeVisible();
  await expect(card.getByRole("row")).toHaveCount(2);
  api.failures.clear();
  await button(page, "Reintentar historial").click();
  await card.getByText("Último entrenamiento").click();
  await expect(card.getByText("Todavía no tienes registros anteriores.")).toBeVisible();
  await expect(page.getByText("50% completado")).toBeVisible();
  expect(api.writes).toHaveLength(2);
  expect(api.writes[1]).toEqual(api.writes[0]);
});

async function mockHistory(page: Page) {
  await mockApi(page);
  const api = {
    empty: false,
    fail: "",
    requests: [] as string[],
    holds: new Map<string, ReturnType<typeof gate>>(),
  };
  await page.route(/\/api\/plans(?:\/[^/]+\/progress)?$/, async (route) => {
    const path = new URL(route.request().url()).pathname;
    api.requests.push(route.request().method() + " " + path);
    const hold = api.holds.get(path);
    if (hold) await hold.wait;
    if (path === api.fail) return route.fulfill({ status: 500, json: { message: "Error" } });
    if (path === "/api/plans") {
      const first = { ...plan, created_at: "2026-12-01", status: "active" };
      return route.fulfill({ json: api.empty ? [] : [
        first, { ...first, id: secondPlanId, name: "Fuerza B", status: "paused" },
      ] });
    }
    const first = path === `/api/plans/${planId}/progress`;
    return route.fulfill({ json: {
      ...planProgress({ completedDays: first ? 1 : 2, advancedDays: first ? 1 : 2, progress: first ? 33 : 67 }),
    } });
  });
  return api;
}

test("LOAD-11: historial vacío y cambio de plan con una respuesta tardía", async ({ page }) => {
  const api = await mockHistory(page);
  api.empty = true;
  const list = gate();
  api.holds.set("/api/plans", list);
  await page.goto("/history");
  await expect(indicator(page, "Cargando historial")).toBeVisible();
  list.release();
  await expect(page.getByText("Todavía no tienes planes registrados.")).toBeVisible();
  api.empty = false;
  await page.reload();
  const first = gate();
  const path = `/api/plans/${planId}/progress`;
  api.holds.set(path, first);
  const cards = page.locator(".history__card");
  const open = cards.first().getByRole("button");
  await open.press("Enter");
  await expect(open).toHaveAttribute("aria-expanded", "true");
  await expect(indicator(page, "Cargando progreso")).toBeVisible();
  await expect.poll(() => api.requests.includes("GET " + path)).toBe(true);
  await cards.last().getByRole("button").click();
  const result = cards.last().getByText("67% del ciclo completado");
  await expect(result).toBeVisible();
  const old = page.waitForResponse(response => response.url().endsWith(path));
  first.release();
  await (await old).finished();
  await expect(open).toHaveAttribute("aria-expanded", "false");
  await expect(result).toBeVisible();
  await expect(page.getByText("33% del ciclo completado")).toHaveCount(0);
  await button(page, "Ocultar progreso").press("Space");
  await expect(result).toHaveCount(0);
});

test("LOAD-12: recuperación independiente del listado y progreso mediante GET", async ({ page }) => {
  const api = await mockHistory(page);
  api.fail = "/api/plans";
  await page.goto("/history");
  await expect(page.getByRole("alert")).toContainText("recuperar el historial");
  api.fail = `/api/plans/${planId}/progress`;
  await button(page, "Reintentar historial").click();
  await button(page, "Consultar progreso").first().click();
  await expect(page.getByRole("alert")).toContainText("recuperar el progreso");
  await expect(page.getByText("Fuerza B")).toBeVisible();
  const before = api.requests.length;
  api.fail = "";
  await button(page, "Reintentar progreso").click();
  await expect(page.getByText("33% del ciclo completado")).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);
  expect(api.requests.slice(before)).toEqual([`GET /api/plans/${planId}/progress`]);
  expect(api.requests.every(request => request.startsWith("GET "))).toBe(true);
});

test("LOAD-13: detalle inmediato, imagen pendiente, ausente, fallida y precargada", async ({ page }) => {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="800"><rect width="640" height="800" fill="gray"/></svg>';
  const data = "data:image/svg+xml," + encodeURIComponent(svg);
  const api = await mockWorkout(page, ["/demo-ok.svg", "", "/demo-error.svg", data]);
  const image = gate();
  await page.route("**/demo-ok.svg", async route => {
    await image.wait;
    await route.fulfill({ contentType: "image/svg+xml", body: svg });
  });
  await page.route("**/demo-error.svg", route => route.fulfill({ status: 404 }));
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto(`/workouts/${workoutId}`);
  await expect(page.getByText("35 kg")).toHaveCount(3);
  await page.evaluate(async src => {
    const cached = new Image();
    cached.src = src;
    await cached.decode();
  }, data);
  const before = api.requests.length;
  const dialog = page.getByRole("dialog");
  const trigger = button(page, "Sentadilla");
  await trigger.press("Enter");
  await expect(dialog.getByText("Descripción de Sentadilla")).toBeVisible();
  await expect(indicator(page, "Cargando imagen")).toBeVisible();
  const media = dialog.locator(".exercise-detail__media");
  const box = await media.boundingBox();
  image.release();
  await expect(dialog.getByRole("img", { name: "Sentadilla" })).toBeVisible();
  expect(await media.boundingBox()).toEqual(box);
  expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await button(page, "Remo").click();
  await expect(dialog.getByText("Descripción de Remo")).toBeVisible();
  await expect(media).toHaveCount(0);
  await expect(dialog.locator("img")).toHaveCount(0);
  await dialog.getByRole("button", { name: "Cerrar" }).click();
  await button(page, "Modo oscuro").click();
  await button(page, "Press").click();
  await expect(media).toHaveCount(0);
  await expect(dialog.locator("img")).toHaveCount(0);
  await expect(dialog.getByText("Descripción de Press")).toBeVisible();
  await page.keyboard.press("Escape");
  await button(page, "Curl").click();
  await expect(dialog.getByRole("img", { name: "Curl" })).toBeVisible();
  await expect(indicator(page, "Cargando imagen")).toHaveCount(0);
  expect(api.requests).toHaveLength(before);
});

test("LOAD-14: logout único, error recuperable y cierre confirmado", async ({ page }) => {
  await mockApi(page);
  const pending = gate();
  let attempts = 0;
  await page.route("**/api/auth/logout", async route => {
    const request = route.request();
    expect(request.method()).toBe("POST");
    expect(request.headers()["x-expected-user-id"]).toBe("11111111-1111-4111-8111-111111111111");
    expect(request.headers()["x-csrf-token"]).toBe("simulated");
    attempts += 1;
    if (attempts === 1) {
      await pending.wait;
      return route.fulfill({ status: 500, json: { message: "Fallo simulado" } });
    }
    return route.fulfill({ status: 204 });
  });

  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  await expect(page.getByText(plan.name)).toBeVisible();
  await button(page, "Modo oscuro").click();
  const logout = button(page, "Cerrar sesión");
  await logout.focus();
  await page.keyboard.press("Enter");
  const busy = button(page, "Cerrando sesión");
  await expect(busy).toBeDisabled();
  await expect(busy).toBeFocused();
  await expect(busy).toHaveAttribute("aria-busy", "true");
  await expect(indicator(page, "Cerrando sesión")).toBeVisible();
  await expect(page.locator(".loading-indicator")).toHaveCount(1);
  await page.keyboard.press("Space");
  await busy.evaluate((node: HTMLButtonElement) => node.click());
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expect.poll(() => attempts).toBe(1);
  pending.release();
  await expect(page.getByRole("alert")).toContainText("No se ha podido cerrar la sesión");
  await expect(logout).toBeEnabled();
  await expect(logout).toBeFocused();
  await expect(page.locator(".header__username")).toHaveText("Demo");
  await expect(page.locator(".loading-indicator")).toHaveCount(0);
  expect(attempts).toBe(1);

  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/login$/);
  await expect(button(page, "Iniciar sesión")).toBeVisible();
  await expect(page.locator(".header__username")).toHaveCount(0);
  await expect(page.getByRole("alert")).toHaveCount(0);
  expect(attempts).toBe(2);
});

test("LOAD-15: renovación transparente y respuesta obsoleta al volver a Historial", async ({ page }) => {
  await mockApi(page);
  const checking = gate();
  const renewing = gate();
  const stale = gate();
  let expired = false;
  let refreshes = 0;
  let reads = 0;
  await page.route("**/api/auth/me", async route => {
    await checking.wait;
    if (expired) return route.fulfill({ status: 401, json: {} });
    return route.fallback();
  });
  await page.route("**/api/auth/refresh", async route => {
    refreshes += 1;
    await renewing.wait;
    expired = false;
    return route.fulfill({ json: { user: {
      id: "11111111-1111-4111-8111-111111111111",
      username: "Demo", role: "user", subscription_type: "free",
    } } });
  });
  await page.route("**/api/plans", async route => {
    reads += 1;
    if (reads === 1) {
      expired = true;
      return route.fulfill({ status: 401, json: {} });
    }
    const previous = reads === 2;
    if (previous) await stale.wait;
    return route.fulfill({ json: [{
      ...plan, created_at: "2026-12-01", status: "active",
      name: previous ? "Plan anterior" : "Plan actual",
    }] });
  });

  await page.goto("/");
  await expect(indicator(page, "Comprobando sesión")).toBeVisible();
  await expect(page.locator(".loading-indicator")).toHaveCount(1);
  checking.release();
  await expect(page.getByText(plan.name)).toBeVisible();
  const history = page.getByRole("link", { name: "Historial" });
  await history.click();
  await expect.poll(() => refreshes).toBe(1);
  await expect(indicator(page, "Cargando historial")).toBeVisible();
  await expect(page.locator(".loading-indicator")).toHaveCount(1);
  await expect(page.locator(".header__username")).toHaveText("Demo");
  renewing.release();
  await expect.poll(() => reads).toBe(2);

  await page.getByRole("link", { name: "Inicio" }).click();
  await expect(page.getByText(plan.name)).toBeVisible();
  await history.click();
  await expect(page.getByText("Plan actual")).toBeVisible();
  const old = page.waitForResponse(response => response.url().endsWith("/api/plans"));
  stale.release();
  await (await old).finished();
  await expect(page.getByText("Plan anterior")).toHaveCount(0);
  await expect(page.getByText("Plan actual")).toBeVisible();
  await expect(page.locator(".loading-indicator")).toHaveCount(0);
  await expect(page.getByRole("alert")).toHaveCount(0);
  expect(refreshes).toBe(1);
});

for (const width of [360, 1440]) {
  for (const theme of ["light", "dark"]) {
    test(`MEDIA: ficha condicional a ${width}px en tema ${theme}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      const images = ["", "   ", "/missing.webp", "/images/exercises/machine-shoulder-press.webp"];
      await mockWorkout(page, images);
      await page.route("**/missing.webp", route => route.fulfill({ status: 404 }));
      await page.goto(`/workouts/${workoutId}`);
      if (theme === "dark") await button(page, "Modo oscuro").click();
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      const dialog = page.getByRole("dialog");
      for (const name of ["Sentadilla", "Remo", "Press", "Curl"]) {
        const failed = name === "Press" ? page.waitForResponse(r => r.url().endsWith("/missing.webp")) : null;
        await button(page, name).click();
        await expect(dialog.getByText("Descripción de " + name)).toBeVisible();
        if (failed) expect((await failed).status()).toBe(404);
        if (name === "Curl") {
          await expect(dialog.getByRole("img", { name })).toBeVisible();
          await expect(dialog.locator(".exercise-detail__media")).toBeVisible();
        } else {
          await expect(dialog.locator("img, .exercise-detail__media")).toHaveCount(0);
          await expect(dialog.locator("h3 + h4")).toHaveText("Descripción");
        }
        expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
        await page.keyboard.press("Escape");
        await expect(button(page, name)).toBeFocused();
      }
      // La siguiente respuesta del catálogo aporta una URL sin cambiar la tarjeta.
      images[0] = images[3];
      await page.reload();
      await button(page, "Sentadilla").click();
      await expect(dialog.getByRole("img", { name: "Sentadilla" })).toBeVisible();
    });
  }
}
