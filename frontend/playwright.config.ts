import { FRONTEND } from "./e2e/origins";
import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",

  // Evitamos interferencias entre pruebas de autenticación.
  fullyParallel: false,
  workers: 1,
  retries: 0,

  timeout: 60000,

  expect: {
    timeout: 15000,
  },

  reporter: [["list"], ["html", { open: "never" }]],

  use: {
    baseURL: FRONTEND,

    // Utilizamos el Chrome instalado en el ordenador.
    channel: "chrome",

    headless: true,

    viewport: {
      width: 1440,
      height: 900,
    },

    // No guardamos trazas que puedan contener credenciales.
    trace: "off",
    screenshot: "off",
    video: "off",
  },
});
