import test from "node:test";
import assert from "node:assert/strict";
import { CSRF_COOKIE_NAME, requireCsrf } from "../src/middlewares/csrf.middleware.js";
import { parseCookies } from "../src/utils/cookies.js";

const response = () => ({
  statusCode: null,
  body: null,
  status(code) { this.statusCode = code; return this; },
  json(body) { this.body = body; return this; },
});

test("parseCookies decodifica cookies y conserva valores", () => {
  assert.deepEqual(parseCookies("a=1; b=hello%20world"), { a: "1", b: "hello world" });
});

test("CSRF rechaza una petición sin cabecera", () => {
  const res = response();
  requireCsrf({ headers: { cookie: `${CSRF_COOKIE_NAME}=token` }, get: () => undefined }, res, () => {
    throw new Error("No debería continuar");
  });
  assert.equal(res.statusCode, 403);
});

test("CSRF acepta el token coincidente en cookie y cabecera", () => {
  const res = response();
  let continued = false;
  requireCsrf(
    {
      headers: { cookie: `${CSRF_COOKIE_NAME}=token` },
      get: (name) => (name === "x-csrf-token" ? "token" : undefined),
    },
    res,
    () => { continued = true; },
  );
  assert.equal(continued, true);
  assert.equal(res.statusCode, null);
});
