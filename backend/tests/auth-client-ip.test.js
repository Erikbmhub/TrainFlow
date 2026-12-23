import { after, test } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { LOCAL_TEST_DATABASE_URL } from "./helpers/test-database-urls.js";

process.env.NODE_ENV = "test";
process.env.DATABASE_URL = LOCAL_TEST_DATABASE_URL;
process.env.RENDER = "true";
delete process.env.AUTH_RENDER_CLIENT_IP;

const local = await import("../src/middlewares/auth-client-ip.middleware.js?local");
process.env.AUTH_RENDER_CLIENT_IP = "true";

const { default: app } = await import("../src/app.js");
const { sequelize } = await import("../src/config/database.js");
const { UserSession } = await import("../src/models/associations.js");
const { resolveAuthClientIp } = await import("../src/middlewares/auth-client-ip.middleware.js");
after(() => sequelize.close());

const header = "CF-Connecting-IP";
const field = (value) => ({ rawHeaders: [header, value], ip: "127.0.0.1" });
const auth = (action, ip) => request(app).post(`/api/auth/${action}`).set(header, ip).send({});
const remaining = (response) => Number(/;\s*r=(\d+)/.exec(response.headers.ratelimit)?.[1]);

test("sin activación explícita no interpreta la cabecera de Render", () => {
  assert.equal(local.renderClientIpEnabled, false);
  assert.equal(local.resolveAuthClientIp(field("192.0.2.1")), "127.0.0.1");
});

test("Render admite una sola dirección válida y normaliza representaciones equivalentes", () => {
  assert.equal(resolveAuthClientIp(field("192.0.2.1")), "192.0.2.1");
  assert.equal(resolveAuthClientIp(field("::ffff:192.0.2.1")), "192.0.2.1");
  assert.equal(resolveAuthClientIp(field("0:0:0:0:0:FFFF:C000:0201")), "192.0.2.1");
  assert.equal(resolveAuthClientIp(field("2001:0DB8:0000:0000:0000:0000:0000:0001")), "2001:db8::1");
  for (const invalid of ["", "192.0.2.1,192.0.2.2", "192.0.2.1:80", "[::1]", "fe80::1%eth0"]) {
    assert.equal(resolveAuthClientIp(field(invalid)), null);
  }
  assert.equal(resolveAuthClientIp({ rawHeaders: [header, "192.0.2.1", header.toLowerCase(), "192.0.2.1"] }), null);
});

test("login separa IP, ignora XFF y comparte cuota con IPv4 mapeada; registro tiene otro límite", async () => {
  assert.equal(app.get("trust proxy"), false);
  const first = await auth("login", "192.0.2.10").set("X-Forwarded-For", "203.0.113.1").expect(400);
  const other = await auth("login", "192.0.2.11").expect(400);
  const again = await auth("login", "::ffff:192.0.2.10").set("X-Forwarded-For", "203.0.113.2").expect(400);
  const register = await auth("register", "192.0.2.10").expect(400);
  assert.deepEqual([first, other, again, register].map(remaining), [9, 9, 8, 4]);
});

test("IPv6 equivalente o dentro del /56 comparte cuota, otro prefijo no", async () => {
  const addresses = ["2001:db8:10:ab01::1", "2001:0DB8:0010:AB01:0:0:0:1", "2001:db8:10:abff::2", "2001:db8:10:ac00::1"];
  const counts = [];
  for (const address of addresses) {
    counts.push(remaining(await auth("login", address).expect(400)));
  }
  assert.deepEqual(counts, [9, 8, 7, 9]);
});

test("login y registro rechazan prueba de IP ausente o múltiple antes del limitador", async () => {
  for (const action of ["login", "register"]) {
    const absent = await request(app).post(`/api/auth/${action}`).send({}).expect(400);
    const multiple = await auth(action, ["192.0.2.20", "192.0.2.21"]).expect(400);
    for (const response of [absent, multiple]) {
      assert.equal(response.body.message, "No se pudo identificar la conexión.");
      assert.equal(response.headers.ratelimit, undefined);
    }
  }
});

test("el metadato ausente admite null y refresh/logout mantienen CSRF", async () => {
  assert.equal(resolveAuthClientIp({ rawHeaders: [] }), null);
  assert.equal(UserSession.getAttributes().ip_address.allowNull, true);
  for (const action of ["refresh", "logout"]) {
    await request(app).post(`/api/auth/${action}`).expect(403);
  }
});
