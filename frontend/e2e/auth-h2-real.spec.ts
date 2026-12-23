import { expect, test, type BrowserContext, type Page, type Route } from "@playwright/test";
import { BACKEND, FRONTEND } from "./origins";

test.use({ serviceWorkers: "block" });
test.skip(process.env.TF023_E2E_LOCAL !== "1", "Requiere el entorno local aislado TF-023");

const auth = (operation: string) => `${BACKEND}/api/auth/${operation}`;
const username = (page: Page) => page.locator(".header__username");
const logoutButton = (page: Page) => page.getByRole("button", { name: "Cerrar sesión", exact: true });

type ChannelGate = {
  held: boolean;
  pending: (() => void)[];
  sent: string[];
  received: number;
  privateHeaderReappeared: boolean;
};
declare global {
  interface Window { h2Channel: ChannelGate }
}

async function isolate(context: BrowserContext) {
  await context.route("**/*", (route) => {
    const origin = new URL(route.request().url()).origin;
    return origin === FRONTEND || origin === BACKEND ? route.continue() : route.abort();
  });
}

async function observeChannel(page: Page) {
  await page.addInitScript(() => {
    const gate: ChannelGate = {
      held: false, pending: [], sent: [], received: 0, privateHeaderReappeared: false,
    };
    window.h2Channel = gate;
    const NativeChannel = window.BroadcastChannel;
    window.BroadcastChannel = class extends NativeChannel {
      postMessage(message: { event: string }) {
        if (this.name !== "trainflow-auth-events") return super.postMessage(message);
        const publish = () => {
          // La aplicación cierra el canal emisor tras postMessage. La entrega
          // diferida usa otro canal nativo y conserva el mensaje original.
          const sender = new NativeChannel("trainflow-auth-events");
          try {
            sender.postMessage(message);
            gate.sent.push(message.event);
          } finally {
            sender.close();
          }
        };
        if (gate.held) gate.pending.push(publish);
        else {
          super.postMessage(message);
          gate.sent.push(message.event);
        }
      }
    };
  });
}

async function releaseNotice(page: Page) {
  await expect.poll(() => page.evaluate(() => window.h2Channel.pending.length)).toBe(1);
  await page.evaluate(() => window.h2Channel.pending.shift()?.());
}

async function signIn(page: Page, account: "A" | "B" = "A") {
  const identifier = process.env[`E2E_USER_${account}`];
  const password = process.env[`E2E_PASSWORD_${account}`];
  if (!identifier || !password) throw new Error("Faltan credenciales sintéticas de TF-023.");
  await page.locator("#login-identifier").fill(identifier);
  await page.locator("#login-password").fill(password);
  await page.getByRole("button", { name: "Iniciar sesión", exact: true }).click();
  await expect(username(page)).toHaveText(identifier);
}

// Las peticiones se detienen antes de enviarlas, sin sustituir sus respuestas.
async function park(page: Page, operation: string) {
  let release!: () => void;
  const wait = new Promise<void>((resolve) => { release = resolve; });
  let entered = false;
  let abort = false;
  const handler = async (route: Route) => {
    if (route.request().method() !== "POST") return route.continue();
    entered = true;
    await wait;
    await (abort ? route.abort("failed") : route.continue());
  };
  await page.route(auth(operation), handler);
  return {
    entered: () => entered,
    proceed: () => release(),
    fail: () => { abort = true; release(); },
    dispose: async () => { release(); await page.unroute(auth(operation), handler); },
  };
}

function reconciliation(page: Page) {
  const statuses: number[] = [];
  let refreshes = 0;
  const requests: string[] = [];
  page.on("request", (request) => {
    if (request.method() === "POST" && request.url() === auth("refresh")) refreshes++;
    const owner = request.headers()["x-expected-user-id"];
    if (request.method() === "GET" && request.url() === auth("me") && owner) requests.push(owner);
  });
  page.on("response", (response) => {
    const request = response.request();
    if (request.url() === auth("me") && request.headers()["x-expected-user-id"]) statuses.push(response.status());
  });
  return { statuses, requests, refreshes: () => refreshes };
}

test.beforeEach(async ({ context }) => { await isolate(context); });

async function tabs(local: Page, context: BrowserContext, remoteAuthenticated: boolean) {
  const remote = await context.newPage();
  await observeChannel(remote);
  await observeChannel(local);
  await remote.goto("/login");
  await expect(remote.locator("#login-identifier")).toBeVisible();
  await local.goto("/login");
  await signIn(local);
  if (remoteAuthenticated) {
    await remote.goto("/");
    await expect(username(remote)).toHaveText(process.env.E2E_USER_A!);
  }
  await remote.evaluate(() => { window.h2Channel.held = true; });
  await local.evaluate(() => { window.h2Channel.sent = []; });
  const owner = await context.request.get(auth("me"));
  expect(owner.status()).toBe(200);
  return { remote, owner: (await owner.json()).user.id as string, checks: reconciliation(local) };
}

async function noEchoOrRefresh(local: Page, checks: ReturnType<typeof reconciliation>) {
  expect(checks.refreshes()).toBe(0);
  expect(await local.evaluate(() => window.h2Channel.sent)).toEqual([]);
}

for (const mode of ["logout", "login"] as const) {
  test(`H2 real · aviso de ${mode} durante logout local fallido`, async ({ page, context, browser }) => {
    const { remote, owner, checks } = await tabs(page, context, mode === "logout");
    const independent = mode === "logout" ? await browser.newContext({ baseURL: FRONTEND }) : undefined;
    try {
      if (independent) {
        await isolate(independent);
        const device = await independent.newPage();
        await device.goto("/login");
        await signIn(device);
      }
      const receiving = await park(page, "logout");
      const sending = await park(remote, mode);
      const remoteOperation = mode === "logout" ? logoutButton(remote).click() : signIn(remote, "B");
      // La promesa de UI se recoge también si una aserción intermedia falla.
      void remoteOperation.catch(() => {});
      try {
        await expect.poll(sending.entered).toBe(true);
        await logoutButton(page).click();
        await expect.poll(() => page.evaluate(async () => {
          const locks = await navigator.locks.query();
          return {
            held: locks.held?.filter((lock) => lock.name === "trainflow-auth-session").length,
            pending: locks.pending?.filter((lock) => lock.name === "trainflow-auth-session").length,
          };
        })).toEqual({ held: 1, pending: 1 });
        expect(receiving.entered()).toBe(false);
        const reply = remote.waitForResponse((response) =>
          response.url() === auth(mode) && response.request().method() === "POST");
        sending.proceed();
        expect((await reply).status()).toBe(mode === "logout" ? 204 : 200);
        await remoteOperation;
        await expect.poll(receiving.entered).toBe(true);
        await releaseNotice(remote);
        await expect(username(page)).toHaveCount(0);
        expect(checks.requests).toEqual([]);
        receiving.fail();
        await expect.poll(() => checks.statuses).toEqual([mode === "logout" ? 401 : 409]);
        await expect(page).toHaveURL(/\/login$/);
        await expect(username(page)).toHaveCount(0);
        expect(checks.requests).toEqual([owner]);
        await noEchoOrRefresh(page, checks);
        if (independent) expect((await independent.request.get(auth("me"))).status()).toBe(200);
        else await expect(username(remote)).toHaveText(process.env.E2E_USER_B!);
      } finally {
        await sending.dispose();
        await receiving.dispose();
      }
    } finally {
      await independent?.close();
    }
  });
}

test("H2 real · un aviso previo no invalida un cierre local confirmado después", async ({ page, context }) => {
  const { remote, checks } = await tabs(page, context, false);
  // Otra familia de A permite un logout elegible con la identidad esperada A.
  await signIn(remote);
  const local = await park(page, "logout");
  try {
    await logoutButton(page).click();
    await expect.poll(local.entered).toBe(true);
    await releaseNotice(remote);
    await expect(username(page)).toHaveCount(0);
    const reply = page.waitForResponse((response) =>
      response.url() === auth("logout") && response.request().method() === "POST");
    local.proceed();
    expect((await reply).status()).toBe(204);
    await expect(page).toHaveURL(/\/login$/);
    expect(checks.requests).toEqual([]);
    expect(checks.refreshes()).toBe(0);
    expect(await page.evaluate(() => window.h2Channel.sent)).toEqual(["session-closed"]);
  } finally {
    await local.dispose();
  }
});

for (const keepAccess of [true, false]) {
  test(`H2 real · reconfirmación manual tras fallo ${keepAccess ? "con" : "sin"} acceso`, async ({ page, context }) => {
    const { remote, owner, checks } = await tabs(page, context, false);
    const failRead = (route: Route) => route.abort("failed");
    await page.route(auth("me"), failRead);
    await signIn(remote);
    await releaseNotice(remote);
    await expect(page.getByText("No se ha podido comprobar la sesión")).toBeVisible();
    await expect(username(page)).toHaveCount(0);
    await page.unroute(auth("me"), failRead);
    if (!keepAccess) await context.clearCookies({ name: "trainflow_access" });
    await page.getByRole("button", { name: "Reintentar", exact: true }).click();
    await expect.poll(() => checks.statuses).toEqual([keepAccess ? 200 : 401]);
    if (keepAccess) await expect(username(page)).toHaveText(process.env.E2E_USER_A!);
    else {
      await expect(page).toHaveURL(/\/login$/);
      await expect(username(page)).toHaveCount(0);
    }
    expect(checks.requests).toEqual([owner, owner]);
    await noEchoOrRefresh(page, checks);
  });
}

test("H2 real · una respuesta privada anterior no restaura A tras cambiar a B", async ({ page, context }) => {
  const switcher = await context.newPage();
  await observeChannel(switcher);
  await switcher.goto("/login");
  await expect(switcher.locator("#login-identifier")).toBeVisible();
  await switcher.evaluate(() => { window.h2Channel.held = true; });
  const { remote, owner, checks } = await tabs(page, context, false);
  let release!: () => void;
  const wait = new Promise<void>((resolve) => { release = resolve; });
  let heldStatus: number | undefined;
  const holdRead = async (route: Route) => {
    const response = await route.fetch();
    heldStatus = response.status();
    await wait;
    await route.fulfill({ response });
  };
  await page.route(auth("me"), holdRead, { times: 1 });
  try {
    await signIn(remote);
    await releaseNotice(remote);
    await expect.poll(() => heldStatus).toBe(200);
    await expect(username(page)).toHaveCount(0);
    await page.evaluate(() => {
      // Registrado después del Provider: confirma que el aviso ya se entregó.
      const channel = new BroadcastChannel("trainflow-auth-events");
      channel.onmessage = () => {
        window.h2Channel.received++;
        channel.close();
      };
      const observer = new MutationObserver(() => {
        if (document.querySelector(".header__username")) {
          window.h2Channel.privateHeaderReappeared = true;
          observer.disconnect();
        }
      });
      observer.observe(document.body, { childList: true, subtree: true });
    });
    await signIn(switcher, "B");
    await releaseNotice(switcher);
    await expect.poll(() => page.evaluate(() => window.h2Channel.received)).toBe(1);
    release();
    await expect.poll(() => checks.statuses).toEqual([200, 409]);
    await expect(page).toHaveURL(/\/login$/);
    await expect(username(page)).toHaveCount(0);
    expect(await page.evaluate(() => window.h2Channel.privateHeaderReappeared)).toBe(false);
    expect(checks.requests).toEqual([owner, owner]);
    await noEchoOrRefresh(page, checks);
  } finally {
    release();
  }
});
