import assert from "node:assert/strict";
import test from "node:test";
import { setImmediate } from "node:timers/promises";
import { OFFLINE_DATABASE_URL } from "./helpers/test-database-urls.js";
import { getJwtSecret } from "../src/config/jwt.ts";

process.env.DATABASE_URL = OFFLINE_DATABASE_URL;
process.env.PORT = "4321";
const { sequelize, connectDB } = await import("../src/config/database.js");
const { default: app } = await import("../src/app.js");
const validSecret = "x".repeat(32);
const invalidMessage = "JWT_SECRET no está configurado correctamente.";

test("JWT reads the current secret and accepts exactly 32 characters", () => {
  delete process.env.JWT_SECRET;
  assert.throws(getJwtSecret, { message: invalidMessage });
  for (const secret of ["", validSecret.slice(1)]) {
    process.env.JWT_SECRET = secret;
    assert.throws(getJwtSecret, { message: invalidMessage });
  }
  process.env.JWT_SECRET = validSecret;
  assert.equal(getJwtSecret(), validSecret);
});

test("connectDB propagates the original failure without exiting", async (t) => {
  const failure = new Error("offline");
  const exit = t.mock.method(process, "exit", () => {});
  t.mock.method(sequelize, "authenticate", async () => { throw failure; });
  await assert.rejects(connectDB(), error => error === failure);
  assert.equal(exit.mock.callCount(), 0);
});

const jwtOk = "Configuración JWT validada correctamente";
const dbOk = "Conexión a PostgreSQL establecida correctamente";

async function startup(t, scenario) {
  const events = [];
  process.env.JWT_SECRET = scenario === "invalid" ? "" : validSecret;
  t.mock.method(console, "log", message => events.push(message));
  t.mock.method(console, "error", (...args) => events.push(args));
  t.mock.method(process, "exit", code => events.push(["exit", code]));
  t.mock.method(sequelize, "authenticate", async () => {
    events.push("authenticate");
    if (scenario === "offline") throw new Error("offline");
    // Diferir la conexión hasta otra vuelta del bucle de eventos.
    await setImmediate();
    events.push("authenticated");
  });
  t.mock.method(app, "listen", (port, ready) => {
    events.push(["listen", port]);
    ready();
  });
  // Ejecutar de nuevo el punto de entrada sin duplicar app ni Sequelize.
  await import(`../src/server.js?scenario=${scenario}`);
  const atImport = [...events];
  // Mantener los mocks hasta que termine la conexión incluso si import() se adelanta.
  if (scenario === "success") await setImmediate();
  return atImport;
}

test("invalid JWT stops startup before authentication", async (t) => {
  assert.deepEqual(await startup(t, "invalid"), [
    ["Error al iniciar el servidor:", invalidMessage], ["exit", 1],
  ]);
});

test("database failure logs once and exits before listening", async (t) => {
  assert.deepEqual(await startup(t, "offline"), [
    jwtOk, "authenticate", ["Error al conectar con PostgreSQL:", "offline"], ["exit", 1],
  ]);
});

test("import waits for deferred authentication and the call to listen", async (t) => {
  assert.deepEqual(await startup(t, "success"), [
    jwtOk, "authenticate", "authenticated", dbOk, ["listen", "4321"],
    "Servidor TrainFlow funcionando en http://localhost:4321",
  ]);
});
