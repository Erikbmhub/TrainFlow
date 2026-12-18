import { expect, test, type Page } from "@playwright/test";
import { BACKEND, FRONTEND } from "./origins";

test.use({ serviceWorkers: "block" });

const userA = { id: "11111111-1111-4111-8111-111111111111", username: "CuentaA", role: "user", subscription_type: "free" };
const userB = { ...userA, id: "22222222-2222-4222-8222-222222222222", username: "CuentaB" };

function barrier() {
  let release!: () => void;
  const wait = new Promise<void>((resolve) => { release = resolve; });
  return { wait, release };
}

async function mockAuth(page: Page, initial: typeof userA | null) {
  const state = {
    user: initial, holdPlan: false, failCheck: false, holdCheck: false,
    identityConflict: false,
    checks: [] as (string | undefined)[], mutations: 0, refreshes: 0,
    expireAccess: false, attempts: new Map<string, number>(),
  };
  const check = { started: barrier(), finish: barrier() };
  const recovered = barrier();
  const allStarted = barrier();
  const mutation = { started: barrier(), finish: barrier() };
  const plan = { started: barrier(), finish: barrier(), sent: barrier() };

  await page.route("**/*", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin !== FRONTEND && url.origin !== BACKEND) return route.abort();
    if (!url.pathname.startsWith("/api/")) {
      return url.origin === FRONTEND ? route.continue() : route.abort();
    }

    const cors = {
      "access-control-allow-origin": FRONTEND,
      "access-control-allow-credentials": "true",
    };
    if (request.method() === "OPTIONS") {
      return route.fulfill({ status: 204, headers: {
          ...cors,
          "access-control-allow-methods": request.headers()["access-control-request-method"],
          "access-control-allow-headers": request.headers()["access-control-request-headers"] ?? "",
      } });
    }
    const respond = (json: unknown, status = 200) =>
      route.fulfill({ json, status, headers: cors });
    switch (`${request.method()} ${url.pathname}`) {
      case "GET /api/auth/me": {
        state.checks.push(request.headers()["x-expected-user-id"]);
        const current = state.user;
        const failCheck = state.failCheck;
        if (state.holdCheck) {
          check.started.release();
          await check.finish.wait;
        }
        if (failCheck) return respond({}, 500);
        if (state.identityConflict) return respond({ code: "SESSION_IDENTITY_CHANGED" }, 409);
        if (state.expireAccess && state.checks.length > 1) return respond({}, 401);
        return current
          ? respond({ user: current })
          : respond({ message: "Sin sesión" }, 401);
      }
      case "POST /api/auth/refresh":
        await allStarted.wait;
        state.refreshes++;
        expect(request.headers()["x-expected-user-id"]).toBe(userA.id);
        state.expireAccess = false;
        return respond({ user: userA });
      case "POST /api/auth/login":
        state.mutations++;
        mutation.started.release();
        await mutation.finish.wait;
        state.user = userB;
        return respond({ user: userB });
      case "POST /api/auth/logout":
        state.mutations++;
        mutation.started.release();
        await mutation.finish.wait;
        return respond({ message: "Fallo simulado" }, 500);
      case "GET /api/plans/active":
        if (!state.holdPlan) return respond(null);
        plan.started.release();
        await plan.finish.wait;
        await respond({
          id: "33333333-3333-4333-8333-333333333333",
          name: "Plan privado anterior",
          days_per_cycle: 3,
          session_minutes: 60,
          workouts: [],
        });
        plan.sent.release();
        return;
      case "GET /api/plans":
        return respond([]);
      default:
        if (url.pathname.startsWith("/api/workouts/")) {
          expect(request.headers()["x-expected-user-id"]).toBe(userA.id);
          const attempts = (state.attempts.get(url.pathname) ?? 0) + 1;
          state.attempts.set(url.pathname, attempts);
          if (state.attempts.size === 3) allStarted.release();
          if (attempts === 1) {
            if (url.pathname.endsWith("/progress")) await recovered.wait;
            return respond({}, 401);
          }
          recovered.release();
          return respond({ message: "Fin de la prueba" }, 401);
        }
        return route.abort();
    }
  });
  return { state, mutation, plan, check };
}

function publish(page: Page, event: "session-closed" | "session-changed") {
  // El receptor de confirmación se crea después del receptor de la aplicación.
  return page.evaluate((event) => new Promise<void>((resolve) => {
    const receiver = new BroadcastChannel("trainflow-auth-events");
    const sender = new BroadcastChannel("trainflow-auth-events");
    receiver.onmessage = () => {
      receiver.close();
      sender.close();
      resolve();
    };
    sender.postMessage({ event, senderId: "tf075-fixture" });
  }), event);
}

test("TF-075 H2 · el cierre remoto prevalece si el logout local falla", async ({ page }) => {
  const { state, mutation } = await mockAuth(page, userA);
  await page.goto("/");
  await expect(page.locator(".header__username")).toHaveText(userA.username);

  await page.getByRole("button", { name: "Cerrar sesión", exact: true }).click();
  await mutation.started.wait;
  try {
    state.user = null;
    await publish(page, "session-closed");
    await expect(page.locator(".header__username")).toHaveCount(0);
  } finally {
    mutation.finish.release();
  }

  await expect(page).toHaveURL(/\/login$/);
  await expect(page.locator(".header__username")).toHaveCount(0);
  expect(state.checks).toEqual([undefined, userA.id]);
  expect(state.refreshes).toBe(0);
});

test("TF-075 H2 · garantía: el login confirmado no se pierde por un aviso previo", async ({ page }) => {
  const { mutation } = await mockAuth(page, null);
  await page.goto("/login");
  await page.locator("#login-identifier").fill("CuentaB");
  await page.locator("#login-password").fill("Ficticia2026!");
  await page.getByRole("button", { name: "Iniciar sesión", exact: true }).click();
  await mutation.started.wait;
  try {
    await publish(page, "session-changed");
  } finally {
    mutation.finish.release();
  }
  await expect(page.locator(".header__username")).toHaveText(userB.username);
});

test("TF-075 H2 · garantía: el cambio remoto desmonta la vista aunque llegue una respuesta anterior", async ({ page }) => {
  const { state, plan } = await mockAuth(page, userA);
  state.holdPlan = true;
  await page.goto("/");
  await plan.started.wait;
  try {
    state.user = userB;
    await publish(page, "session-changed");
    await expect(page).toHaveURL(/\/login$/);
  } finally {
    plan.finish.release();
  }
  await plan.sent.wait;
  await expect(page.getByText("Plan privado anterior")).toHaveCount(0);
  await expect(page.locator(".header__username")).toHaveCount(0);
});

test("TF-075 · varios avisos durante logout fallido se reconcilian una sola vez sin adoptar B", async ({ page }) => {
  const { state, mutation } = await mockAuth(page, userA);
  await page.goto("/");
  await page.getByRole("button", { name: "Cerrar sesión", exact: true }).click();
  await mutation.started.wait;
  try {
    state.user = userB;
    await publish(page, "session-closed");
    await publish(page, "session-changed");
    await publish(page, "session-changed");
    await expect(page.locator(".header__username")).toHaveCount(0);
  } finally {
    mutation.finish.release();
  }
  await expect(page).toHaveURL(/\/login$/);
  expect(state.checks).toEqual([undefined, userA.id]);
  expect(state.mutations).toBe(1);
});

test("TF-075 · un aviso entregado tarde reconfirma A; un cierre posterior sí la retira", async ({ page }) => {
  const { state } = await mockAuth(page, userA);
  await page.goto("/");
  const username = page.locator(".header__username");
  await expect(username).toHaveText(userA.username);
  await publish(page, "session-changed");
  await expect.poll(() => state.checks.length).toBe(2);
  await expect(username).toHaveText(userA.username);
  state.user = null;
  await publish(page, "session-closed");
  await expect(page).toHaveURL(/\/login$/);
  expect(state.checks).toEqual([undefined, userA.id, userA.id]);
});

test("TF-075 · un cierre posterior descarta una reconfirmación antigua en vuelo", async ({ page }) => {
  const { state, check } = await mockAuth(page, userA);
  await page.goto("/");
  await expect(page.locator(".header__username")).toHaveText(userA.username);
  state.holdCheck = true;
  await publish(page, "session-changed");
  await check.started.wait;
  try {
    state.user = null;
    await publish(page, "session-closed");
    await publish(page, "session-changed");
    await expect(page.locator(".header__username")).toHaveCount(0);
    expect(state.checks).toHaveLength(2);
  } finally {
    check.finish.release();
  }
  await expect(page).toHaveURL(/\/login$/);
  expect(state.checks).toEqual([undefined, userA.id, userA.id]);
});

test("TF-075 · error recuperable de identidad oculta datos y reintenta solo para A", async ({ page }) => {
  const { state } = await mockAuth(page, userA);
  await page.goto("/");
  await expect(page.locator(".header__username")).toHaveText(userA.username);
  state.failCheck = true;
  await publish(page, "session-changed");
  await expect(page.getByText("No se ha podido comprobar la sesión")).toBeVisible();
  await expect(page.locator(".header__username")).toHaveCount(0);
  state.failCheck = false;
  state.user = userB;
  await page.getByRole("button", { name: "Reintentar", exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  expect(state.checks).toEqual([undefined, userA.id, userA.id]);
  expect(state.refreshes).toBe(0);
});

for (const mode of ["ausente", "fallido"]) {
  test(`TF-075 · login confirmado con BroadcastChannel ${mode}`, async ({ page }) => {
    await page.addInitScript((mode) => {
      Object.defineProperty(window, "BroadcastChannel", {
        value: mode === "ausente" ? undefined : class {
          constructor() { throw new Error("Canal bloqueado"); }
        },
      });
    }, mode);
    const { state, mutation } = await mockAuth(page, null);
    mutation.finish.release();
    await page.goto("/login");
    await page.locator("#login-identifier").fill(userB.username);
    await page.locator("#login-password").fill("Ficticia2026!");
    await page.getByRole("button", { name: "Iniciar sesión", exact: true }).click();
    await expect(page.locator(".header__username")).toHaveText(userB.username);
    expect(state.mutations).toBe(1);
  });
}

test("TF-075 · sin Web Locks no se envía un logout sin coordinación", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "locks", { value: undefined }));
  const { state } = await mockAuth(page, userA);
  await page.goto("/");
  await page.getByRole("button", { name: "Cerrar sesión", exact: true }).click();
  await expect(page.locator("#logout-error")).toBeVisible();
  await expect(page.locator(".header__username")).toHaveText(userA.username);
  expect(state.mutations).toBe(0);
});

test("TF-075 · StrictMode deja una sola suscripción y cierra las retiradas", async ({ page }) => {
  await page.addInitScript(() => {
    const counters = { subscribed: 0, removed: 0, closed: 0 };
    Object.assign(window, { authCounters: counters });
    const original = window.BroadcastChannel;
    window.BroadcastChannel = class extends original {
      constructor(name: string) {
        super(name);
        if (name !== "trainflow-auth-events") return;
        const add = this.addEventListener.bind(this);
        const remove = this.removeEventListener.bind(this);
        this.addEventListener = (...args: Parameters<typeof add>) => {
          counters.subscribed++;
          add(...args);
        };
        this.removeEventListener = (...args: Parameters<typeof remove>) => {
          counters.removed++;
          remove(...args);
        };
      }
      close() {
        if (this.name === "trainflow-auth-events") counters.closed++;
        super.close();
      }
    };
  });
  await mockAuth(page, userA);
  await page.goto("/");
  await expect(page.locator(".header__username")).toHaveText(userA.username);
  const counters = await page.evaluate(() => Reflect.get(window, "authCounters"));
  expect(counters.subscribed - counters.removed).toBe(1);
  expect(counters.closed).toBe(counters.removed);
  // React solo repite montaje y limpieza de efectos en desarrollo.
  if (await page.locator('script[src="/@vite/client"]').count()) {
    expect(counters.removed).toBeGreaterThan(0);
  }
});

test("TF-075 · un 409 tras confirmar login pero antes de liberar el lock retira B", async ({ page }) => {
  await page.addInitScript(() => {
    const request = navigator.locks.request.bind(navigator.locks);
    Object.defineProperty(navigator.locks, "request", {
      value: (name: string, options: LockOptions, operation: LockGrantedCallback<unknown>) =>
        request(name, options, async (lock) => {
          const result = await operation(lock);
          if (name === "trainflow-auth-session") {
            await new Promise<void>((resolve) => {
              window.addEventListener("tf075-release", () => resolve(), { once: true });
              document.documentElement.dataset.tf075 = "confirmed";
            });
          }
          return result;
        }),
    });
  });
  const { state, mutation } = await mockAuth(page, null);
  mutation.finish.release();
  await page.goto("/login");
  await page.locator("#login-identifier").fill(userB.username);
  await page.locator("#login-password").fill("Ficticia2026!");
  await page.getByRole("button", { name: "Iniciar sesión", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-tf075", "confirmed");
  try {
    state.identityConflict = true;
    await publish(page, "session-changed");
    await expect(page.locator(".header__username")).toHaveCount(0);
  } finally {
    await page.evaluate(() => window.dispatchEvent(new Event("tf075-release")));
  }
  await expect(page.locator("#login-identifier")).toBeVisible();
  expect(state.checks).toEqual([undefined, userB.id]);
  expect(state.refreshes).toBe(0);
});

test("TF-075 · se descarta un error obsoleto si otro aviso exige una lectura nueva", async ({ page }) => {
  const { state, check } = await mockAuth(page, userA);
  await page.goto("/");
  await expect(page.locator(".header__username")).toHaveText(userA.username);
  state.holdCheck = true;
  state.failCheck = true;
  await publish(page, "session-changed");
  await check.started.wait;
  try {
    state.failCheck = false;
    await publish(page, "session-changed");
  } finally {
    check.finish.release();
  }
  await expect.poll(() => state.checks.length).toBe(3);
  await expect(page.locator(".header__username")).toHaveText(userA.username);
  await expect(page.getByText("No se ha podido comprobar la sesión")).toHaveCount(0);
});

test("TF-075 · tres 401 comparten recuperación y el tardío reutiliza generación sin un segundo retry", async ({ page }) => {
  const { state } = await mockAuth(page, userA);
  state.expireAccess = true;
  await page.context().addCookies([{ url: FRONTEND, name: "trainflow_csrf", value: "simulated" }]);
  await page.goto("/workouts/33333333-3333-4333-8333-333333333333");
  await expect.poll(() => [...state.attempts.values()]).toEqual([2, 2, 2]);
  await expect(page.locator(".header__username")).toHaveText(userA.username);
  expect(state.refreshes).toBe(1);
  expect(state.checks).toHaveLength(2);
});
