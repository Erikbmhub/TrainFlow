import { FRONTEND } from "./origins";
import { expect, test, type Page } from "@playwright/test";

test.use({ serviceWorkers: "block" });

const session = "22222222-2222-4222-8222-222222222222";
const resourceUuid = (value: number) =>
  `00000000-0000-4000-8000-${String(value).padStart(12, "0")}`;
const planId = resourceUuid(8);
const workoutId = resourceUuid(1);
const exerciseId = (value: number) => resourceUuid(value);

function gate() {
  let release!: () => void;
  const wait = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { wait, release };
}

async function openWorkout(
  page: Page,
  count: number,
  started = true,
  day = 1,
  prescribed = 1,
  tracking = "reps",
  engine = false,
) {
  const api = {
    writes: [] as number[],
    starts: 0,
    reads: 0,
    finishes: [] as object[],
    discards: [] as object[],
    holds: new Map<string, ReturnType<typeof gate>>(),
    lose: "",
    conflict: false,
    failRead: false,
    startConflict: false,
    paused: false,
    day,
    cycle: 1,
    advanced: false,
    planReads: 0,
    failPlan: false,
    wrongDay: false,
    failSet: false,
    duplicate: false,
    payloads: [] as Record<string, number>[],
    corrections: [] as {
      method: string;
      version: string | null;
      body: Record<string, number> | null;
    }[],
    references: 0,
    histories: 0,
    noteWrites: 0,
    failNote: false,
    note: "",
    failCorrection: false,
    staleCorrection: false,
  };
  let uuid = session;
  let status = started ? "active" : "pending";
  let version = 1;
  const sets: {
    id: string;
    workout_exercise_id: string;
    set_number: number;
    session_uuid?: string;
    rpe?: number;
  }[] = [];
  const completed = () =>
    Array.from({ length: count }, (_, i) => exerciseId(i + 1)).filter((id) =>
      Array.from({ length: prescribed }, (_, n) => n + 1).every((n) =>
        sets.some((s) => s.workout_exercise_id === id && s.set_number === n),
      ),
    );
  const snapshot = () => ({
    workoutSessionId: session,
    sessionUuid: uuid,
    workoutId,
    status,
    version: String(version),
    canWrite: status === "active" && !api.paused,
    registeredSetCount: sets.length,
    pendingPlannedSets: Math.max(0, count * prescribed - sets.length),
    progress: Math.round((100 * completed().length) / count),
    isCompleted: completed().length === count,
    cycleNumber: 1,
    dayNumber: api.day,
    startedAt: "2026-12-14T10:00:00Z",
    finishedAt: status === "finished" ? "2026-12-14T11:00:00Z" : null,
    discardedAt: status === "discarded" ? "2026-12-14T11:00:00Z" : null,
    firstPerformedAt: sets.length ? "2026-12-14T10:30:00Z" : null,
    lastPerformedAt: sets.length ? "2026-12-14T10:45:00Z" : null,
    isFinished: status === "finished",
    advanced: api.advanced,
    advanceReason: api.advanced ? "finish" : "none",
    totalExercises: count,
    notes: api.note
      ? [
          {
            workoutExerciseId: exerciseId(1),
            exerciseName: "Movimiento 1",
            comment: api.note,
          },
        ]
      : [],
    registeredSets: [...sets],
    completedExercises: completed(),
    pendingExercises: Array.from({ length: count }, (_, i) => exerciseId(i + 1)).filter(
      (id) => !completed().includes(id),
    ),
  });
  const plan = {
    id: planId,
    name: "Fuerza",
    days_per_cycle: 3,
    session_minutes: 60,
    workouts: [1, 2, 3].map((id) => ({
      id: exerciseId(id === day ? 1 : id === 1 ? day : id),
      day_number: id,
      estimated_minutes: 60,
      name: "Día de fuerza " + id,
      workoutExercises: [],
    })),
  };
  const planState = () => ({
    planId,
    currentCycle: api.cycle,
    nextDay: api.day,
    daysPerCycle: 3,
    completedDays: api.day - 1,
    advancedDays: api.day - 1,
    progress: Math.round((100 * (api.day - 1)) / 3),
    activeSession: status === "active" ? snapshot() : null,
    lastAdvancedAt: null,
    lastCompletedAt: null,
    nextWorkout: null,
    days: [
      {
        id: exerciseId(1),
        name: "Día 1",
        dayNumber: 1,
        totalExercises: count,
        advanced: api.advanced,
        progress: snapshot().progress,
        isCompleted: snapshot().isCompleted,
      },
    ],
  });
  await page.context().addCookies([
    {
      url: FRONTEND,
      name: "trainflow_csrf",
      value: "simulated",
    },
  ]);
  await page.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const path = url.pathname;
    if (
      url.origin === FRONTEND &&
      req.method() === "GET" &&
      !path.startsWith("/api/") &&
      !["xhr", "fetch"].includes(req.resourceType())
    ) {
      return route.continue();
    }

    if (path === "/api/auth/me") {
      return route.fulfill({
        json: {
          user: {
            id: "11111111-1111-4111-8111-111111111111",
            username: "Entrenador12",
            role: "user",
            subscription_type: "free",
          },
        },
      });
    }
    if (path.endsWith("/history")) api.histories++;
    if (path === `/api/workouts/${workoutId}/references`) {
      api.references++;
      return route.fulfill({
        json: {
          [exerciseId(101)]: {
            setsFinishedAt: "2026-12-08T12:00:00Z",
            commentFinishedAt: "2026-12-03T12:00:00Z",
            comment: "Controlar el descenso",
            sets: [
              {
                set_number: 1,
                additional: false,
                reps: 8,
                weight_kg: 32.5,
                rpe: 7.5,
              },
              {
                set_number: 2,
                additional: true,
                reps: 6,
                weight_kg: 30,
                rpe: 8,
              },
            ],
          },
          [exerciseId(102)]: {
            sets: [],
            setsFinishedAt: null,
            comment: "Solo comentario",
            commentFinishedAt: "2026-12-05T12:00:00Z",
          },
        },
      });
    }
    if (path === `/api/workouts/${workoutId}`) {
      return route.fulfill({
        json: {
          id: workoutId,
          name: "Fuerza",
          day_number: day,
          estimated_minutes: 60,
          plan: { status: "active" },
          workoutExercises: Array.from({ length: count }, (_, i) => ({
            id: exerciseId(i + 1),
            exercise_order: i + 1,
            block_type: "main",
            sets: prescribed,
            reps: 8,
            exercise: {
              id: exerciseId(101 + i),
              name: "Movimiento " + (i + 1),
              tracking_type: tracking,
            },
          })),
        },
      });
    }
    if (path === "/api/plans/active") return route.fulfill({ json: plan });
    if (path === `/api/plans/${planId}`)
      return route.fulfill({ status: api.failPlan ? 500 : 200, json: plan });
    if (path === `/api/plans/${planId}/progress`) {
      api.planReads++;
      return route.fulfill({ json: planState() });
    }
    if (path === `/api/workouts/${workoutId}/progress`) {
      return route.fulfill({
        json: {
          ...(engine ? { prescriptionCycle: 1, prescription: { [exerciseId(1)]: { suggestion: { weight: 62.5, reason: "Series completas" } } } } : {}),
          sessions: [snapshot()],
          activeSession: status === "active" ? snapshot() : null,
        },
      });
    }
    if (path === `/api/workouts/${workoutId}/sessions`) {
      api.starts++;
      if (api.wrongDay)
        return route.fulfill({
          status: 409,
          json: {
            code: "DAY_MISMATCH",
            message: "El día o ciclo previsto ha cambiado.",
          },
        });
      status = "active";
      if (api.startConflict)
        return route.fulfill({
          status: 409,
          json: { code: "ACTIVE_SESSION_EXISTS" },
        });
      uuid = req.postDataJSON().session_uuid;
      await api.holds.get("start")?.wait;
      if (api.lose === "start") return route.abort();
      return route.fulfill({ status: 201, json: snapshot() });
    }
    if (path === `/api/workout-sessions/${session}`) {
      api.reads++;
      if (api.failRead) return route.abort();
      return route.fulfill({ json: snapshot() });
    }
    if (path === `/api/workout-sessions/${session}/exercises/${exerciseId(1)}/note`) {
      api.noteWrites++;
      if (api.failNote)
        return route.fulfill({
          status: 400,
          json: { message: "Comentario no válido." },
        });
      if (url.searchParams.get("expectedVersion") !== String(version))
        return route.fulfill({
          status: 409,
          json: { code: "SESSION_VERSION_CONFLICT" },
        });
      const created = !api.note;
      api.note = req.method() === "DELETE" ? "" : req.postDataJSON().comment;
      version++;
      if (api.lose === "note") return route.abort();
      return api.note
        ? route.fulfill({ status: created ? 201 : 200, json: snapshot() })
        : route.fulfill({ status: 204 });
    }
    if (path.startsWith(`/api/workout-sessions/${session}/`)) {
      const discard = path.endsWith("/discard");
      (discard ? api.discards : api.finishes).push(req.postDataJSON());
      await api.holds.get("close")?.wait;
      if (api.conflict) {
        api.conflict = false;
        sets.push({ id: exerciseId(2), workout_exercise_id: exerciseId(2), session_uuid: uuid, set_number: 1, rpe: 7 });
        version++;
        return route.fulfill({
          status: 409,
          json: { code: "SESSION_VERSION_CONFLICT" },
        });
      }
      version++;
      status = discard ? "discarded" : "finished";
      if (!discard && sets.length) {
        api.advanced = true;
        if (++api.day === 4) {
          api.cycle++;
          api.day = 1;
          api.advanced = false;
        }
      }
      if (api.lose === "close") return route.abort();
      return route.fulfill({
        json: { session: snapshot(), planProgress: planState() },
      });
    }
    if (path.startsWith("/api/exercise-history/")) {
      const expected = url.searchParams.get("expectedVersion");
      const method = req.method();
      const body = method === "PATCH" ? req.postDataJSON() : null;
      api.corrections.push({ method, version: expected, body });
      const i = sets.findIndex((row) => row.id === path.split("/").pop());
      if (i < 0) return route.fulfill({ status: 404, json: {} });
      await api.holds.get("correction")?.wait;
      if (api.failCorrection)
        return route.fulfill({
          status: 400,
          json: { message: "Dato inválido" },
        });
      if (api.staleCorrection) {
        version++;
        Object.assign(sets[i], { reps: 12 });
        api.staleCorrection = false;
      }
      if (expected !== String(version))
        return route.fulfill({
          status: 409,
          json: { code: "SESSION_VERSION_CONFLICT" },
        });
      version++;
      if (method === "DELETE") sets.splice(i, 1);
      else Object.assign(sets[i], body);
      if (api.lose === method) return route.abort();
      return method === "DELETE"
        ? route.fulfill({ status: 204 })
        : route.fulfill({
            json: { session: snapshot(), exerciseHistory: sets[i] },
          });
    }
    const match = path.match(/^\/api\/workout-exercises\/([^/]+)\/sets$/);
    if (req.method() === "POST" && match) {
      const id = match[1];
      api.writes.push(Number(id.slice(-2)));
      api.payloads.push(req.postDataJSON());
      if (api.failSet)
        return route.fulfill({
          status: 400,
          json: { message: "Comprueba los datos" },
        });
      const exerciseHistory = {
        id: exerciseId(version),
        workout_exercise_id: id,
        ...req.postDataJSON(),
      };
      if (api.duplicate) {
        sets.push({ ...exerciseHistory, reps: 12 });
        version++;
        return route.fulfill({
          status: 409,
          json: { code: "SET_ALREADY_EXISTS", message: "Serie ocupada" },
        });
      }
      sets.push(exerciseHistory);
      version++;
      const result = { exerciseHistory, session: snapshot() };
      await api.holds.get("set" + Number(id.slice(-2)))?.wait;
      if (api.lose === "set") return route.abort();
      return route.fulfill({ status: 201, json: result });
    }
    if (path === "/api/plans" && api.note)
      return route.fulfill({ json: [plan] });
    if (path.endsWith("/history") || path === "/api/plans")
      return route.fulfill({ json: [] });
    return route.abort();
  });
  await page.goto(`/workouts/${workoutId}`);
  await expect(
    page.getByRole("button", { name: "Movimiento " + count }),
  ).toBeVisible();
  return api;
}

async function checkLayout(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(() => {
        const rect = (selector: string) =>
          document.querySelector(selector)!.getBoundingClientRect();
        const header = rect(".header");
        const panel = rect(".workout-progress");
        const footer = rect(".footer");
        return (
          Math.abs(header.top) < 1 &&
          Math.abs(panel.top - header.bottom) < 1 &&
          panel.bottom < footer.top &&
          footer.bottom <= innerHeight + 1 &&
          panel.left >= 0 &&
          panel.right <= innerWidth &&
          document.documentElement.scrollWidth <= innerWidth
        );
      }),
    )
    .toBe(true);
}

async function scrollWorkout(page: Page) {
  await page.evaluate(() =>
    window.scrollTo(0, document.documentElement.scrollHeight / 2),
  );
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  await checkLayout(page);
  await page.evaluate(() =>
    window.scrollTo(0, document.documentElement.scrollHeight),
  );
  await checkLayout(page);
  const last = page.getByRole("button", { name: "Guardar serie" }).last();
  await expect(last).toBeInViewport({ ratio: 1 });
  expect(
    await last.evaluate((el) => {
      const box = el.getBoundingClientRect();
      return (
        box.bottom <=
          document.querySelector(".footer")!.getBoundingClientRect().top &&
        box.top >=
          document.querySelector(".workout-progress")!.getBoundingClientRect()
            .bottom
      );
    }),
  ).toBe(true);
}

test("WORK-01: barra móvil a 320 y 360 px, cabecera variable y ambos temas", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await openWorkout(page, 6);
  await checkLayout(page);
  expect(
    await page.evaluate(
      () =>
        document.querySelector(".header__actions")!.getBoundingClientRect()
          .top >=
        document.querySelector(".header__brand")!.getBoundingClientRect()
          .bottom,
    ),
  ).toBe(true);
  await scrollWorkout(page);
  const header = page.getByRole("banner");
  const initial = await header.evaluate(
    (el) => el.getBoundingClientRect().height,
  );
  // Simulamos un aviso de varias líneas sin cambiar la anchura del viewport.
  await header.evaluate((el) => {
    const message = document.createElement("p");
    message.className = "header__session-error";
    message.textContent =
      "No se ha podido cerrar la sesión. Inténtalo de nuevo.";
    el.append(message);
  });
  expect(
    await header.evaluate((el) => el.getBoundingClientRect().height),
  ).toBeGreaterThan(initial);
  await checkLayout(page);
  await header.evaluate((el) =>
    el.querySelector(".header__session-error")!.remove(),
  );
  await page.setViewportSize({ width: 360, height: 740 });
  await page.getByRole("button", { name: "Modo oscuro" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await checkLayout(page);
  await scrollWorkout(page);
});

test("WORK-02: escritorio, teclado, último ejercicio y salida sin estilos residuales", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openWorkout(page, 8);
  await checkLayout(page);
  await scrollWorkout(page);
  const last = page.getByRole("button", { name: "Movimiento 8" });
  await last.evaluate((el) => el.scrollIntoView({ block: "start" }));
  await last.focus();
  await page.keyboard.press("Tab");
  const lastExercise = page.getByRole("article").filter({
    has: last,
  });

  await expect(
    lastExercise.getByText("Último entrenamiento", { exact: true }),
  ).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("Repeticiones").last()).toBeFocused();
  expect(
    await page.evaluate(() => {
      const focus = document.activeElement!.getBoundingClientRect();
      return (
        focus.top >=
          document.querySelector(".workout-progress")!.getBoundingClientRect()
            .bottom &&
        focus.bottom <=
          document.querySelector(".footer")!.getBoundingClientRect().top
      );
    }),
  ).toBe(true);
  await page.getByRole("link", { name: "Historial" }).click();
  await expect(page).toHaveURL(/\/history$/);
  await expect(page.getByRole("banner")).toHaveCSS("position", "static");
  await expect(page.locator(".workout-progress")).toHaveCount(0);
  expect(
    await page.evaluate(() =>
      ["--workout-top", "--workout-bottom"].every(
        (key) => !document.documentElement.style.getPropertyValue(key),
      ),
    ),
  ).toBe(true);
});

test("WORK-03: progreso confirmado del 0 al 50 y al 100 %, sin cierre automático", async ({
  page,
}) => {
  const { writes } = await openWorkout(page, 2, false);
  const progress = page.getByRole("progressbar", {
    name: "Progreso del entrenamiento",
  });
  const finish = page.getByRole("button", { name: "Finalizar entrenamiento" });
  await expect(progress).toHaveCount(0);
  await page.getByRole("button", { name: "Iniciar entrenamiento" }).click();
  for (let i = 0; i <= 2; i++) {
    await expect(progress).toHaveAttribute("value", String(i * 50));
    await expect(
      page.getByText(i + "/2 ejercicios", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText(i * 50 + "% completado", { exact: true }),
    ).toBeVisible();
    await checkLayout(page);
    if (i === 2) break;
    await expect(finish).toBeEnabled();
    const card = page.locator(".exercise-card").nth(i);
    await card.getByLabel("Repeticiones").fill("8");
    await card.getByLabel("RPE real").fill("7");
    await card.getByRole("button", { name: "Guardar serie" }).click();
  }
  expect(writes).toEqual([1, 2]);
  await expect(finish).toBeEnabled();
  await expect(page).toHaveURL(new RegExp(`/workouts/${workoutId}$`));
});

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const finish = (page: Page) => button(page, "Finalizar entrenamiento");
const progress = (page: Page) =>
  page.getByRole("progressbar", { name: "Progreso del entrenamiento" });
async function save(page: Page, index = 0) {
  const card = page.locator(".exercise-card").nth(index);
  await card.getByLabel("Repeticiones").fill("8");
  await card.getByLabel("RPE real").fill("7");
  await card.getByRole("button", { name: "Guardar serie" }).click();
}

test("WORK-04: inicio único y recarga sin series, pausa y reanudación", async ({
  page,
}) => {
  const api = await openWorkout(page, 2, false);
  const hold = gate();
  api.holds.set("start", hold);
  await button(page, "Iniciar entrenamiento").evaluate(
    (el: HTMLButtonElement) => {
      el.click();
      el.click();
    },
  );
  await expect(page.getByText("Iniciando entrenamiento...")).toBeVisible();
  hold.release();
  await expect(finish(page)).toBeEnabled();
  api.paused = true;
  await page.reload();
  await expect(finish(page)).toBeDisabled();
  await expect(button(page, "Guardar serie").first()).toBeDisabled();
  api.paused = false;
  await page.reload();
  await expect(progress(page)).toHaveAttribute("value", "0");
  await expect(finish(page)).toBeEnabled();
  expect(api.starts).toBe(1);
});

test("WORK-05: el 100 % sigue abierto al recargar hasta el cierre explícito", async ({
  page,
}) => {
  const api = await openWorkout(page, 1);
  await save(page);
  await expect(progress(page)).toHaveAttribute("value", "100");
  await page.reload();
  await expect(progress(page)).toHaveAttribute("value", "100");
  expect(api.finishes).toHaveLength(0);
  await finish(page).click();
  await expect(
    page.getByText("Entrenamiento completado · 100 %"),
  ).toBeVisible();
  expect(api.finishes).toEqual([
    { expectedVersion: "2", confirmPartial: false },
  ]);
  expect(api.planReads).toBe(0);
});

test("WORK-06: confirmación parcial móvil con porcentaje, pendientes y series", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const api = await openWorkout(page, 2);
  await button(page, "Modo oscuro").click();
  await save(page);
  await expect(progress(page)).toHaveAttribute("value", "50");
  await finish(page).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("50 % completado · Series registradas: 1");
  await expect(dialog.getByRole("listitem")).toHaveText(["Movimiento 2"]);
  expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
  await button(page, "Finalizar igualmente").click();
  await expect(page.getByText("Finalizado parcialmente · 50 %")).toBeVisible();
  await expect(page.getByText("Siguiente entrenamiento: día 2")).toBeVisible();
  await expect(page.getByText(/100 %/)).toHaveCount(0);
  expect(api.finishes).toEqual([
    { expectedVersion: "2", confirmPartial: true },
  ]);
});

test("WORK-07: cancelar por teclado conserva foco y valores sin escribir", async ({
  page,
}) => {
  const api = await openWorkout(page, 2);
  await save(page);
  await expect(progress(page)).toHaveAttribute("value", "50");
  const input = page.getByLabel("Repeticiones").last();
  await input.fill("9");
  await finish(page).focus();
  await page.keyboard.press("Enter");
  await expect(button(page, "Continuar entrenando")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(finish(page)).toBeFocused();
  await finish(page).click();
  await button(page, "Continuar entrenando").click();
  await expect(input).toHaveValue("9");
  expect(api.finishes).toHaveLength(0);
});

test("WORK-08: descartar una ejecución vacía conserva el día", async ({
  page,
}) => {
  const api = await openWorkout(page, 1);
  await finish(page).click();
  await expect(page.getByRole("dialog")).toContainText("Series registradas: 0");
  await button(page, "Descartar entrenamiento").click();
  await expect(page.getByText("Entrenamiento descartado.")).toBeVisible();
  await expect(page.getByText("Siguiente entrenamiento: día 1")).toBeVisible();
  expect(api.discards).toEqual([
    { expectedVersion: "1", confirmDiscard: true },
  ]);
  expect(api.finishes).toHaveLength(0);
});

test("WORK-19: respuestas de serie y cierre perdidas, consulta fallida y recuperación sin repetir", async ({
  page,
}) => {
  const api = await openWorkout(page, 1);
  api.lose = "set";
  await save(page);
  await expect(progress(page)).toHaveAttribute("value", "100");
  api.lose = "close";
  api.failRead = true;
  await finish(page).click();
  await expect(button(page, "Consultar estado")).toBeEnabled();
  await expect(finish(page)).toBeDisabled();
  api.failRead = false;
  await button(page, "Consultar estado").click();
  await expect(
    page.getByText("Entrenamiento finalizado al 100 %."),
  ).toBeVisible();
  expect(api.finishes).toHaveLength(1);
  expect(api.writes).toEqual([1]);
  expect(api.reads).toBe(3);
});

test("WORK-20: una versión anterior no revierte otra serie ni navega tras abandonar la vista", async ({
  page,
}) => {
  const api = await openWorkout(page, 2);
  const hold = gate();
  api.holds.set("set1", hold);
  await save(page);
  await expect.poll(() => api.writes.length).toBe(1);
  await save(page, 1);
  await expect(progress(page)).toHaveAttribute("value", "100");
  await expect(finish(page)).toBeDisabled();
  hold.release();
  await expect(finish(page)).toBeEnabled();
  await expect(progress(page)).toHaveAttribute("value", "100");
  const close = gate();
  api.holds.set("close", close);
  await finish(page).click();
  await expect.poll(() => api.finishes.length).toBe(1);
  expect(api.finishes[0]).toEqual({
    expectedVersion: "3",
    confirmPartial: false,
  });
  const historyHeading = page.getByRole("heading", { name: "Historial", exact: true });
  let lateResponse;
  try {
    await page.getByRole("link", { name: "Historial" }).click();
    await expect(page).toHaveURL(/\/history$/);
    // pushState puede cambiar la URL antes de que React desmonte Workout.
    await expect(page.locator("section.workout")).toHaveCount(0);
    await expect(historyHeading).toBeVisible();
    lateResponse = page.waitForResponse((response) =>
      response.request().method() === "POST" && response.url().endsWith("/finish"),
    );
  } finally {
    close.release();
  }
  const response = await lateResponse;
  expect(response.status()).toBe(200);
  expect(await response.finished()).toBeNull();
  await expect(page).toHaveURL(/\/history$/);
  await expect(historyHeading).toBeVisible();
});

test("WORK-21: impedir cierre mientras se guarda y escritura durante cierre", async ({
  page,
}) => {
  const api = await openWorkout(page, 2);
  const hold = gate();
  api.holds.set("set1", hold);
  await save(page);
  await expect(finish(page)).toBeDisabled();
  expect(api.finishes).toHaveLength(0);
  hold.release();
  await expect(progress(page)).toHaveAttribute("value", "50");
  const closing = gate();
  api.holds.set("close", closing);
  await finish(page).click();
  await button(page, "Finalizar igualmente").click();
  await expect(page.getByText("Finalizando...")).toBeVisible();
  await expect(button(page, "Guardar serie")).toBeDisabled();
  closing.release();
  await expect(page).toHaveURL(/\/plan$/);
});

test("WORK-22: un solo cierre ante doble pulsación y error posterior del plan", async ({
  page,
}) => {
  const api = await openWorkout(page, 1);
  await save(page);
  await expect(progress(page)).toHaveAttribute("value", "100");
  api.failPlan = true;
  await finish(page).evaluate((el: HTMLButtonElement) => {
    el.click();
    el.click();
  });
  await expect(page.getByRole("alert")).toContainText(
    "Entrenamiento finalizado al 100 %.",
  );
  api.failPlan = false;
  await button(page, "Reintentar consulta").click();
  await expect(page.getByText("Siguiente entrenamiento: día 2")).toBeVisible();
  expect(api.finishes).toHaveLength(1);
});

test("WORK-24: el último día cerrado da paso al día 1 del nuevo ciclo", async ({
  page,
}) => {
  await openWorkout(page, 1, true, 3);
  await save(page);
  await expect(progress(page)).toHaveAttribute("value", "100");
  await finish(page).click();
  await expect(page.getByText("Ciclo 2", { exact: true })).toBeVisible();
  await expect(page.getByText("0/3 días avanzados")).toBeVisible();
  await expect(page.getByText("Siguiente entrenamiento: día 1")).toBeVisible();
});

test("WORK-19: conflicto de versión exige nueva confirmación con los datos actuales", async ({
  page,
}) => {
  const api = await openWorkout(page, 3);
  api.conflict = true;
  await save(page);
  await expect(progress(page)).toHaveAttribute("value", "33");
  await finish(page).click();
  await button(page, "Finalizar igualmente").click();
  await expect(progress(page)).toHaveAttribute("value", "67");
  await expect(page.getByRole("alert")).toContainText(
    "El progreso ha cambiado",
  );
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(api.finishes).toHaveLength(1);
  await finish(page).click();
  await expect(page.getByRole("dialog")).toContainText("Series registradas: 2");
  await button(page, "Finalizar igualmente").click();
  await expect(page).toHaveURL(/\/plan$/);
  expect(api.finishes[1]).toEqual({
    expectedVersion: "3",
    confirmPartial: true,
  });
});

for (const mode of ["conflicto", "respuesta perdida"]) {
  test("WORK-04: recupera el inicio tras " + mode, async ({ page }) => {
    const api = await openWorkout(page, 1, false);
    api.startConflict = mode === "conflicto";
    api.lose = "start";
    await button(page, "Iniciar entrenamiento").click();
    await expect(finish(page)).toBeEnabled();
    await expect(progress(page)).toHaveAttribute("value", "0");
    expect(api.starts).toBe(1);
  });
}

test("WORK-06: una serie al 0 % permite cierre parcial, nunca descarte", async ({
  page,
}) => {
  const api = await openWorkout(page, 1, true, 1, 2);
  await save(page);
  await expect(page.getByText("Series realizadas: 1/2")).toBeVisible();
  await finish(page).click();
  await expect(page.getByRole("dialog")).toContainText(
    "0 % completado · Series registradas: 1",
  );
  await button(page, "Finalizar igualmente").click();
  await expect(page.getByText("Finalizado parcialmente · 0 %")).toBeVisible();
  expect(api.discards).toHaveLength(0);
  expect(api.finishes).toHaveLength(1);
});

test("WORK-04: un día desactualizado no abre la ejecución ni permite registrar", async ({
  page,
}) => {
  const api = await openWorkout(page, 1, false);
  api.wrongDay = true;
  await button(page, "Iniciar entrenamiento").click();
  await expect(page.getByRole("alert")).toContainText(
    "El día o ciclo previsto ha cambiado",
  );
  await expect(button(page, "Guardar serie")).toHaveCount(0);
  expect(api.starts).toBe(1);
  expect(api.writes).toHaveLength(0);
});

test("WORK-09: diez adicionales, recarga y cierre sin aumentar el progreso", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const api = await openWorkout(page, 2);
  const add = button(page, "Añadir serie");
  await expect(add).toHaveCount(0);
  await save(page);
  for (let i = 1; i <= 10; i++) {
    await add.click();
    await expect(
      page.getByText("Registrar serie adicional " + i, { exact: true }),
    ).toBeVisible();
    await button(page, "Guardar serie adicional").click();
    await expect(page.locator(".set-form__extra-badge")).toHaveCount(i);
  }
  expect(api.payloads.map((p) => p.set_number)).toEqual(
    Array.from({ length: 11 }, (_, i) => i + 1),
  );
  await page.reload();
  await expect(page.getByText("Series adicionales: 10/10")).toBeVisible();
  await expect(add).toHaveCount(0);
  await expect(progress(page)).toHaveAttribute("value", "50");
  await expect(
    page.getByRole("progressbar", { name: "Progreso del ejercicio" }).first(),
  ).toHaveAttribute("value", "1");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await finish(page).click();
  await expect(page.getByRole("dialog")).toContainText(
    "Series registradas: 11",
  );
  await button(page, "Finalizar igualmente").click();
  await expect(page.getByText("Finalizado parcialmente · 50 %")).toBeVisible();
  expect(api.finishes).toEqual([
    { expectedVersion: "12", confirmPartial: true },
  ]);
});

test("WORK-10: cancelación local, error recuperable y posición ocupada en otra pestaña", async ({
  page,
}) => {
  const api = await openWorkout(page, 1);
  await save(page);
  const add = button(page, "Añadir serie");
  const submit = button(page, "Guardar serie adicional");
  await add.click();
  const requests: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/api/")) requests.push(r.url());
  });
  await button(page, "Cancelar").click();
  await expect(add).toBeVisible();
  expect(requests).toEqual([]);
  await add.click();
  await page.getByLabel("Repeticiones").fill("9");
  api.failSet = true;
  await submit.click();
  await expect(page.getByText("Comprueba los datos")).toBeVisible();
  await expect(page.getByLabel("Repeticiones")).toHaveValue("9");
  api.failSet = false;
  api.duplicate = true;
  await submit.click();
  await expect(page.getByText("Serie ocupada")).toBeVisible();
  await expect(page.locator(".set-form__extra-row")).toContainText("12");
  await expect(submit).toHaveCount(0);
  await add.click();
  await expect(page.getByText("Registrar serie adicional 2")).toBeVisible();
  await expect(page.getByLabel("Repeticiones")).toHaveValue("9");
  api.duplicate = false;
  await submit.click();
  await expect(page.getByText("Series adicionales: 2/10")).toBeVisible();
  expect(api.payloads.map((p) => p.set_number)).toEqual([1, 2, 2, 3]);
});

for (const tracking of [
  "reps",
  "weight_reps",
  "time",
  "distance",
  "distance_time",
  "weight_distance",
  "weight_time",
  "weight_distance_time",
]) {
  test(
    "WORK-11: adicional con RPE y métricas de " + tracking,
    async ({ page }) => {
      const api = await openWorkout(page, 1, true, 1, 1, tracking);
      const fields: Record<string, [string, number]> = {
        weight: ["weight_kg", 25],
        reps: ["reps", 8],
        time: ["duration_seconds", 121],
        distance: ["distance_meters", 300],
      };
      const metrics = Object.fromEntries(
        tracking.split("_").map((k) => fields[k]),
      );
      for (const [name, value] of Object.entries(metrics))
        await page.locator('input[name="' + name + '"]').fill(String(value));
      await page.getByLabel("RPE real").fill("7");
      await button(page, "Guardar serie").click();
      await button(page, "Añadir serie").click();
      await page.getByLabel("RPE real").fill("");
      await button(page, "Guardar serie adicional").click();
      expect(api.payloads).toHaveLength(1);
      await page.getByLabel("RPE real").fill("8");
      await button(page, "Guardar serie adicional").click();
      await expect(page.getByText("Series adicionales: 1/10")).toBeVisible();
      if (metrics.duration_seconds)
        await expect(
          page.getByRole("cell", { name: "121", exact: true }),
        ).toHaveCount(2);
      expect(api.payloads[1]).toEqual({
        session_uuid: session,
        set_number: 2,
        rpe: 8,
        ...metrics,
      });
      await button(page, "Editar serie 2").click();
      const dialog = page.getByRole("dialog");
      for (const [name, value] of Object.entries(metrics))
        await expect(dialog.locator('input[name="' + name + '"]')).toHaveValue(
          String(value),
        );
      await dialog.getByLabel("RPE real").fill("9");
      await button(page, "Guardar cambios").click();
      await expect(dialog).toHaveCount(0);
      expect(api.corrections).toEqual([
        { method: "PATCH", version: "3", body: { ...metrics, rpe: 9 } },
      ]);
    },
  );
}

test("WORK-12: edición, cancelación, validación y conflicto con otra pestaña", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const api = await openWorkout(page, 1);
  await save(page);
  const edit = button(page, "Editar serie 1");
  await edit.click();
  const dialog = page.getByRole("dialog");
  const input = dialog.getByLabel("Repeticiones");
  await expect(input).toHaveValue("8");
  await input.fill("10");
  await page.keyboard.press("Escape");
  await expect(edit).toBeFocused();
  expect(api.corrections).toHaveLength(0);
  await edit.click();
  await expect(input).toHaveValue("8");
  await input.fill("10");
  const confirm = button(page, "Guardar cambios");
  await dialog.getByLabel("RPE real").fill("11");
  await confirm.click();
  expect(api.corrections).toHaveLength(0);
  await dialog.getByLabel("RPE real").fill("8.5");
  api.failCorrection = true;
  await confirm.click();
  await expect(dialog.getByRole("alert")).toContainText("Dato inválido");
  await expect(input).toHaveValue("10");
  api.failCorrection = false;
  api.staleCorrection = true;
  await confirm.click();
  await expect(dialog.getByRole("alert")).toContainText("Revisa");
  await expect(dialog).toContainText("Repeticiones: 12");
  await expect(input).toHaveValue("10");
  const hold = gate();
  api.holds.set("correction", hold);
  await confirm.evaluate((el: HTMLButtonElement) => {
    el.click();
    el.click();
  });
  await expect(dialog.getByText("Guardando cambios...")).toBeVisible();
  await expect(page.locator(".workout__finish-button")).toBeDisabled();
  hold.release();
  await expect(dialog).toHaveCount(0);
  expect(api.corrections).toHaveLength(3);
  expect(api.corrections[2]).toEqual({
    method: "PATCH",
    version: "3",
    body: { reps: 10, rpe: 8.5 },
  });
  await expect(
    page.getByRole("cell", { name: "10", exact: true }),
  ).toBeVisible();
  await finish(page).click();
  await expect(page).toHaveURL(/\/plan$/);
  expect(api.finishes).toEqual([
    { expectedVersion: "4", confirmPartial: false },
  ]);
});

test("WORK-13: borrar y recuperar huecos planificados y adicionales sin renumerar", async ({
  page,
}) => {
  const api = await openWorkout(page, 1);
  await button(page, "Modo oscuro").click();
  await save(page);
  for (let n = 0; n < 2; n++) {
    await button(page, "Añadir serie").click();
    await button(page, "Guardar serie adicional").click();
  }
  await button(page, "Eliminar serie 2").click();
  await button(page, "Cancelar").click();
  expect(api.corrections).toHaveLength(0);
  await button(page, "Eliminar serie 2").click();
  await button(page, "Confirmar eliminación").click();
  await expect(button(page, "Eliminar serie 2")).toHaveCount(0);
  await expect(button(page, "Editar serie 3")).toBeVisible();
  await expect(progress(page)).toHaveAttribute("value", "100");
  await button(page, "Añadir serie").click();
  await expect(page.getByText("Registrar serie adicional 1")).toBeVisible();
  await button(page, "Guardar serie adicional").click();
  await button(page, "Eliminar serie 1").click();
  await button(page, "Confirmar eliminación").click();
  await expect(progress(page)).toHaveAttribute("value", "0");
  await expect(button(page, "Añadir serie")).toHaveCount(0);
  await expect(button(page, "Editar serie 3")).toBeVisible();
  await save(page);
  await expect(progress(page)).toHaveAttribute("value", "100");
  expect(api.payloads.map((p) => p.set_number)).toEqual([1, 2, 3, 2, 1]);
  expect(api.corrections.map((c) => c.version)).toEqual(["4", "6"]);
});

test("WORK-14: pérdida de respuestas de edición y borrado, solo reintenta consultas", async ({
  page,
}) => {
  const api = await openWorkout(page, 1);
  await save(page);
  await button(page, "Añadir serie").click();
  await button(page, "Guardar serie adicional").click();
  await button(page, "Editar serie 2").click();
  await page.getByRole("dialog").getByLabel("Repeticiones").fill("14");
  api.lose = "PATCH";
  await button(page, "Guardar cambios").click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.locator(".set-form__extra-row")).toContainText("14");
  api.lose = "DELETE";
  api.failRead = true;
  await button(page, "Eliminar serie 2").click();
  await button(page, "Confirmar eliminación").click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText(
    "consultar",
  );
  api.failRead = false;
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Consultar estado" })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.locator(".set-form__extra-row")).toHaveCount(0);
  await expect(finish(page)).toBeEnabled();
  expect(api.corrections.map((c) => c.method)).toEqual(["PATCH", "DELETE"]);
  api.paused = true;
  await page.reload();
  await expect(finish(page)).toBeDisabled();
  await expect(button(page, "Editar serie 1")).toHaveCount(0);
  await expect(button(page, "Eliminar serie 1")).toHaveCount(0);
});

test("WORK-14: DELETE confirmado y fallo posterior del progreso no repite la eliminación", async ({
  page,
}) => {
  const api = await openWorkout(page, 1);
  await save(page);
  await button(page, "Eliminar serie 1").click();
  api.failRead = true;
  await button(page, "Confirmar eliminación").click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("alert")).toContainText("Serie eliminada.");
  api.failRead = false;
  await dialog.getByRole("button", { name: "Consultar estado" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(progress(page)).toHaveAttribute("value", "0");
  await expect(button(page, "Guardar serie")).toBeEnabled();
  expect(api.corrections).toHaveLength(1);
  expect(api.reads).toBe(2);
});

test("WORK-15: borrador, error, guardado, recarga, edición y eliminación", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  const api = await openWorkout(page, 1);
  const field = page.getByRole("textbox", { name: "Mis comentarios" });
  const submit = button(page, "Guardar comentario");
  await field.fill("   ");
  await expect(submit).toBeDisabled();
  await field.fill("a".repeat(1001));
  await expect(submit).toBeDisabled();
  await field.fill("Una\nlínea");
  await finish(page).click();
  await expect(page.getByText(/Guarda o cancela/)).toBeVisible();
  page.once("dialog", (d) => d.dismiss());
  await page.getByRole("link", { name: /Volver a mi plan/ }).click();
  expect(api.noteWrites).toBe(0);
  api.failNote = true;
  await submit.click();
  await expect(page.getByText("Comentario no válido.")).toBeVisible();
  await expect(field).toHaveValue("Una\nlínea");
  api.failNote = false;
  await submit.click();
  await expect(page.getByText("Comentario guardado.")).toBeVisible();
  await page.reload();
  await button(page, "Editar comentario").click();
  await expect(field).toHaveValue("Una\nlínea");
  await field.fill("Corregido");
  page.once("dialog", (d) => d.accept());
  await submit.click();
  await expect(page.getByText("Corregido")).toBeVisible();
  page.once("dialog", (d) => d.dismiss());
  await button(page, "Eliminar comentario").click();
  expect(api.noteWrites).toBe(3);
  page.once("dialog", (d) => d.accept());
  await button(page, "Eliminar comentario").click();
  await expect(page.getByText("Comentario eliminado.")).toBeVisible();
  await expect(field).toHaveValue("");
  expect(api.noteWrites).toBe(4);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("WORK-16: respuesta perdida, cierre solo con notas e historial", async ({
  page,
}) => {
  const api = await openWorkout(page, 1);
  api.lose = "note";
  await page
    .getByRole("textbox", { name: "Mis comentarios" })
    .fill("Revisar técnica");
  await button(page, "Guardar comentario").click();
  await expect(page.getByText("Comentario guardado.")).toBeVisible();
  expect(api.noteWrites).toBe(1);
  await finish(page).click();
  await expect(page.getByText(/sin avanzar/)).toBeVisible();
  await button(page, "Finalizar igualmente").click();
  await expect(page).toHaveURL(/\/plan$/);
  expect(api.discards).toHaveLength(0);
  expect(api.finishes).toEqual([
    { expectedVersion: "2", confirmPartial: true },
  ]);
  expect(api.day).toBe(1);
  await page.goto("/history");
  await button(page, "Consultar progreso").click();
  await button(page, "Comentarios del día 1").click();
  await expect(page.getByText("Revisar técnica")).toBeVisible();
});

test("WORK-17: referencias agrupadas, fechas, adicionales y registro independiente", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 760 });
  const api = await openWorkout(page, 3);
  const panels = page.locator("details.exercise-card__history");
  await expect(panels).toHaveCount(3);
  await expect(page.getByText("Controlar el descenso")).not.toBeVisible();
  for (const summary of await panels.locator("summary").all())
    await summary.press("Enter");
  await expect(panels.first().locator("time").first()).toHaveAttribute(
    "datetime",
    "2026-12-08T12:00:00Z",
  );
  await expect(panels.first().locator("time").last()).toHaveAttribute(
    "datetime",
    "2026-12-03T12:00:00Z",
  );
  for (const label of [
    "Planificada",
    "32.5 kg",
    "8 reps.",
    "RPE 7.5",
    "Adicional",
    "Controlar el descenso",
  ])
    await expect(
      panels.first().getByText(label, { exact: true }),
    ).toBeVisible();
  await expect(panels.nth(1).getByText("Solo comentario")).toBeVisible();
  await expect(
    panels.last().getByText("Todavía no tienes registros anteriores."),
  ).toBeVisible();
  await expect(page.getByLabel("Repeticiones").first()).toHaveValue("");
  await expect(
    page.getByRole("textbox", { name: "Mis comentarios" }).first(),
  ).toHaveValue("");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await save(page);
  await expect(progress(page)).toHaveAttribute("value", "33");
  await save(page, 1);
  await expect(progress(page)).toHaveAttribute("value", "67");
  await expect(panels.first().getByText("Controlar el descenso")).toBeVisible();
  expect(api.references).toBe(1);
  expect(api.histories).toBe(0);
});

test("ENGINE: carga opcional, confirmación temporal, recuperación sin duplicar y ficha sin imagen", async ({ page }) => {
  const api = await openWorkout(page, 1, true, 1, 2, "weight_reps", true);
  const kg = page.locator('input[name="weight_kg"]');
  await expect(kg).toHaveAttribute("placeholder", "62.5");
  await expect(kg).toHaveValue("");
  await button(page,"Guardar serie").click();
  expect(api.writes).toHaveLength(0);
  await button(page,"Usar 62.5 kg").click();
  await expect(kg).toHaveValue("62.5");
  await kg.fill("60");
  await page.locator('input[name="reps"]').fill("8");
  await page.locator('input[name="rpe"]').fill("6");
  await button(page,"Guardar serie").click();
  await expect(page.getByText("Primera serie completada.")).toBeVisible();
  await expect(page.getByText("Primera serie completada.")).toHaveCount(0);
  await page.reload();
  await expect(button(page,"Editar serie 1")).toBeVisible();
  await expect(page.locator(".training-feedback")).toHaveCount(0);
  await button(page,"Movimiento 1").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.locator("dialog img, dialog .exercise-detail__media")).toHaveCount(0);
});
