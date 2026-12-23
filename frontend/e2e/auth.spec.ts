import { test, expect } from "@playwright/test";
import type { Page, BrowserContext } from "@playwright/test";

// ========================================
// 1. CONFIGURACIÓN DE LAS PRUEBAS
// ========================================

import { FRONTEND, BACKEND } from "./origins";
import { isRefresh, observeRefresh } from "./refresh-observer";

const USER_A = {
  identifier: process.env.E2E_USER_A ?? "",
  password: process.env.E2E_PASSWORD_A ?? "",
};

const USER_B = {
  identifier: process.env.E2E_USER_B ?? "",
  password: process.env.E2E_PASSWORD_B ?? "",
};

type Credentials = typeof USER_A;

// ========================================
// 2. FUNCIONES AUXILIARES
// ========================================

// Impedimos peticiones del navegador a servidores externos.
test.beforeEach(async ({ context }) => {
  await context.route("**/*", async (route) => {
    const origin = new URL(route.request().url()).origin;

    if (origin === FRONTEND || origin === BACKEND) {
      await route.continue();
    } else {
      await route.abort();
    }
  });
});

async function login(
  page: Page,
  credentials: Credentials = USER_A,
): Promise<void> {
  if (!credentials.identifier || !credentials.password) {
    throw new Error("Faltan las credenciales de prueba.");
  }

  await page.goto("/login");

  await page.locator("#login-identifier")
    .fill(credentials.identifier);

  await page.locator("#login-password")
    .fill(credentials.password);

  await page.getByRole("button", {
    name: "Iniciar sesión",
    exact: true,
  }).click();

  await expect(page.locator(".header__username"))
    .toBeVisible();

  await expect(page).toHaveURL(`${FRONTEND}/`);
}

async function logout(page: Page): Promise<void> {
  await page.getByRole("button", {
    name: "Cerrar sesión",
    exact: true,
  }).click();

  await expect(page).toHaveURL(/\/login$/);
}

async function removeAccessToken(
  context: BrowserContext,
): Promise<void> {
  await context.clearCookies({
    name: "trainflow_access",
  });

  const cookies = await context.cookies();

  expect(cookies.some(
    (cookie) => cookie.name === "trainflow_access",
  )).toBe(false);

  expect(cookies.some(
    (cookie) => cookie.name === "trainflow_refresh",
  )).toBe(true);
}

// ========================================
// 3. PRUEBAS E2E
// ========================================

test("E2E-01: Protege las rutas privadas", async ({ page }) => {
  for (const route of ["/", "/history", "/plan"]) {
    await page.goto(route);

    await expect(page).toHaveURL(/\/login$/);
  }
});

test("E2E-02: Rechaza credenciales incorrectas y permite login válido", async ({ page }) => {
  await page.goto("/login");

  await page.locator("#login-identifier")
    .fill(USER_A.identifier);

  await page.locator("#login-password")
    .fill("Incorrecta123!");

  await page.getByRole("button", {
    name: "Iniciar sesión",
    exact: true,
  }).click();

  await expect(page.locator(".login__error"))
    .toBeVisible();

  await expect(page).toHaveURL(/\/login$/);

  await login(page);
});

test("E2E-03: Mantiene la sesión al recargar", async ({ page }) => {
  await login(page);

  const username = await page.locator(".header__username")
    .innerText();

  await page.reload();

  await expect(page.locator(".header__username"))
    .toHaveText(username);
});

test("E2E-04: Renueva automáticamente el access token", async ({ page, context }) => {
  await login(page);

  const attempts = observeRefresh(context);
  // Descargar el documento anterior antes de retirar la cookie: ninguna
  // lectura privada de esa vista debe competir con la restauración inicial.
  await page.goto("about:blank");
  await expect(page).toHaveURL("about:blank");
  await removeAccessToken(context);
  expect(attempts()).toEqual([]);

  const renewal = page.waitForResponse((response) => isRefresh(response.request()));
  await page.goto("/");

  const response = await renewal;

  expect(response.status()).toBe(200);

  await expect(page.locator(".header__username"))
    .toHaveText(USER_A.identifier);

  const cookies = await context.cookies();

  expect(cookies.some(
    (cookie) => cookie.name === "trainflow_access",
  )).toBe(true);
  expect(attempts()).toEqual([{ status: 200, completion: "finished" }]);
});

test("E2E-05: Coordina una única renovación entre tres pestañas", async ({ page, context }) => {
  await login(page);

  const second = await context.newPage();
  const third = await context.newPage();

  await Promise.all([
    second.goto("/"),
    third.goto("/"),
  ]);

  const pages = [page, second, third];

  for (const current of pages) {
    await expect(current.locator(".header__username"))
      .toBeVisible();
  }

  const renewals: number[] = [];

  context.on("response", (response) => {
    if (
      response.url().endsWith("/api/auth/refresh") &&
      response.request().method() === "POST"
    ) {
      renewals.push(response.status());
    }
  });

  await removeAccessToken(context);

  await Promise.all(
    pages.map((current) => current.reload()),
  );

  for (const current of pages) {
    await expect(current.locator(".header__username"))
      .toBeVisible();
  }

  expect(renewals).toEqual([200]);
});

test("E2E-06: Comparte la sesión entre pestañas", async ({ page, context }) => {
  await login(page);

  const username = await page.locator(".header__username")
    .innerText();

  const second = await context.newPage();

  await second.goto("/");

  await expect(second.locator(".header__username"))
    .toHaveText(username);
});

test("E2E-07: Sincroniza el logout entre pestañas", async ({ page, context }) => {
  await login(page);

  const second = await context.newPage();

  await second.goto("/history");

  await expect(second.locator(".header__username"))
    .toBeVisible();

  await logout(page);

  // La segunda pestaña debe reaccionar sin recargar.
  await expect(second).toHaveURL(/\/login$/);

  await expect(second.locator(".header__username"))
    .toHaveCount(0);

  const cookies = await context.cookies();

  expect(cookies.filter(
    (cookie) => cookie.name.startsWith("trainflow_"),
  )).toHaveLength(0);
});

test("E2E-08: Invalida la pestaña antigua al cambiar de cuenta", async ({ page, context }) => {
  await login(page);

  const usernameA = await page.locator(".header__username")
    .innerText();

  const second = await context.newPage();

  await second.goto("/history");

  await expect(second.locator(".header__username"))
    .toHaveText(usernameA);

  await logout(page);
  await login(page, USER_B);

  const usernameB = await page.locator(".header__username")
    .innerText();

  expect(usernameB).not.toBe(usernameA);

  await expect(second).toHaveURL(/\/login$/);

  await expect(second.locator(".header__username"))
    .toHaveCount(0);
});

test("E2E-09: Recupera la sesión tras un error de red", async ({ page }) => {
  await login(page);

  const endpoint = "**/api/auth/me";

  // Bloqueamos únicamente la consulta de autenticación.
  await page.route(endpoint, (route) => route.abort());

  await page.reload();

  await expect(page.getByText(
    "No se ha podido comprobar la sesión",
  )).toBeVisible();

  // Restablecemos la comunicación.
  await page.unroute(endpoint);

  await page.getByRole("button", {
    name: "Reintentar",
    exact: true,
  }).click();

  await expect(page.locator(".header__username"))
    .toBeVisible();
});
