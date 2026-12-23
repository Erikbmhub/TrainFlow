import { after, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import request from "supertest";
import { LOCAL_TEST_DATABASE_URL } from "./helpers/test-database-urls.js";

const directory = await mkdtemp(join(tmpdir(), "tf075-alpha-web-"));
after(() => rm(directory, { recursive: true, force: true }));
await writeFile(join(directory, "index.html"), "<h1>Alfa de prueba</h1>");
await writeFile(join(directory, "app.css"), "body { color: black; }");
const origin = "https://alpha.example.test";
process.env.NODE_ENV = "test";
process.env.DATABASE_URL = LOCAL_TEST_DATABASE_URL;
process.env.JWT_SECRET = "test-secret-with-at-least-32-characters";
process.env.ALPHA_WEB_DIR = directory;
process.env.FRONTEND_URL = origin;

const { default: app } = await import("../src/app.js");
const { sequelize } = await import("../src/config/database.js");
const { User, SessionFamily, UserSession } = await import("../src/models/associations.js");
const { hashPassword } = await import("../src/services/auth.service.js");
after(() => sequelize.close());

test("alfa sirve la SPA y sus activos sin sustituir el API ni Swagger", async () => {
  const page = await request(app).get("/history").set("Accept", "text/html").expect(200);
  assert.match(page.text, /Alfa de prueba/);
  assert.equal(page.headers["cache-control"], "no-cache");
  await request(app).get("/app.css").expect(200, "body { color: black; }");
  await request(app).get("/missing.js").expect(404);
  await request(app).get("/api/missing").set("Accept", "text/html").expect(404, "Not Found");
  await request(app).get("/api-docs/").expect(200);
  const spec = await request(app).get("/api-docs.json").expect(200);
  assert.ok(spec.body.paths["/api/auth/login"]);
});

test("alfa no confía en proxy y no confunde CORS con autorización de escrituras", async (t) => {
  assert.equal(app.get("trust proxy"), false);
  const transaction = t.mock.method(sequelize, "transaction", async () => {
    assert.fail("Una escritura de origen rechazado no debe iniciar una transacción.");
  });
  for (const supplied of [undefined, "null", "https://otro.example.test", `${origin}:444`]) {
    let action = request(app).post("/api/auth/login").set("X-Forwarded-Host", "alpha.example.test");
    if (supplied !== undefined) action = action.set("Origin", supplied);
    const response = await action.send({ identifier: "Cuenta", password: "Ficticia2026!" })
      .expect(403, { message: "Origen no autorizado." });
    assert.equal(response.headers["cache-control"], "no-store");
    assert.equal(response.headers["set-cookie"], undefined);
  }
  assert.equal(transaction.mock.callCount(), 0);
  await request(app).post("/api/plans").expect(403, { message: "Origen no autorizado." });
  await request(app).post("/api/plans").set("Origin", origin).expect(401);
  await request(app).options("/api/auth/login")
    .set("Origin", origin).set("Access-Control-Request-Method", "POST").expect(204);
  const read = await request(app).get("/api/auth/me").expect(401);
  assert.equal(read.headers["cache-control"], "no-store");
});

test("login alfa conserva la proyección pública y emite cookies seguras sin dominio", async (t) => {
  const password = "Ficticia2026!";
  const user = User.build({
    username: "Cuenta",
    email: "cuenta@example.test",
    password_hash: await hashPassword(password),
  });
  const date = new Date("2026-01-01T00:00:00Z");
  const expected = {
    id: user.id, username: user.username, email: user.email,
    role: "user", subscription_type: "free", profile_image_url: null,
    is_active: true, email_verified: false,
    created_at: date.toISOString(), updated_at: date.toISOString(),
  };
  t.mock.method(user, "toJSON", () => ({
    ...expected, password_hash: "privado", google_id: "privado", future_internal_field: "privado",
  }));
  t.mock.method(User, "scope", () => ({ findOne: async () => user }));
  t.mock.method(SessionFamily, "create", async (values) => SessionFamily.build(values));
  t.mock.method(UserSession, "create", async (values) => UserSession.build(values));
  t.mock.method(sequelize, "transaction", async (callback) => callback({}));
  const response = await request(app).post("/api/auth/login").set("Origin", origin)
    .send({ identifier: user.username, password }).expect(200);
  assert.deepEqual(response.body.user, expected);
  assert.equal(response.headers["cache-control"], "no-store");
  const cookies = response.headers["set-cookie"].map((header) => {
    const [value, ...attributes] = header.split(/;\s*/);
    return { name: value.split("=", 1)[0], attributes };
  });
  assert.deepEqual(cookies.map(({ name }) => name).sort(),
    ["trainflow_access", "trainflow_csrf", "trainflow_refresh"]);
  for (const { name, attributes } of cookies) {
    assert.ok(attributes.includes("Secure"));
    assert.ok(attributes.includes("SameSite=Lax"));
    assert.ok(attributes.includes("Path=/"));
    assert.ok(!attributes.some((attribute) => attribute.toLowerCase().startsWith("domain=")));
    assert.equal(attributes.includes("HttpOnly"), name !== "trainflow_csrf");
  }
});

test("no-store se conserva tanto al limpiar cookies como al rechazar CSRF", async () => {
  const call = () => request(app).post("/api/auth/logout").set("Origin", origin);
  const denied = await call().expect(403);
  assert.equal(denied.headers["cache-control"], "no-store");
  assert.equal(denied.headers["set-cookie"], undefined);
  const closed = await call().set("Cookie", "trainflow_csrf=sintetico")
    .set("X-CSRF-Token", "sintetico").expect(204);
  assert.equal(closed.headers["cache-control"], "no-store");
  assert.equal(closed.headers["set-cookie"].length, 3);
});
