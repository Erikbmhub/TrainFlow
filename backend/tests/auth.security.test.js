import test from "node:test";
import assert from "node:assert/strict";
import {
  CSRF_COOKIE_NAME,
  requireCsrf,
} from "../src/middlewares/csrf.middleware.js";
import { parseCookies } from "../src/utils/cookies.js";

const response = () => ({
  statusCode: null,
  body: null,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
});

test("parseCookies decodifica cookies y conserva valores", () => {
  assert.deepEqual(parseCookies("a=1; b=hello%20world"), {
    a: "1",
    b: "hello world",
  });
});

test("CSRF rechaza una petición sin cabecera", () => {
  const res = response();
  requireCsrf(
    { headers: { cookie: `${CSRF_COOKIE_NAME}=token` }, get: () => undefined },
    res,
    () => {
      throw new Error("No debería continuar");
    },
  );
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
    () => {
      continued = true;
    },
  );
  assert.equal(continued, true);
  assert.equal(res.statusCode, null);
});
// Rechaza peticiones sin cookie CSRF.
test("CSRF rechaza una petición sin cookie", () => {
  const res = response();

  requireCsrf(
    {
      headers: {},
      get: () => "token",
    },
    res,
    () => {
      assert.fail("No debería continuar");
    },
  );

  assert.equal(res.statusCode, 403);
  assert.equal(res.body.message, "Token CSRF no válido.");
});

// Rechaza tokens con diferente contenido.
test("CSRF rechaza tokens diferentes de igual longitud", () => {
  const res = response();

  requireCsrf(
    {
      headers: { cookie: `${CSRF_COOKIE_NAME}=token` },
      get: () => "xxxxx",
    },
    res,
    () => {
      assert.fail("No debería continuar");
    },
  );

  assert.equal(res.statusCode, 403);
});

// Rechaza tokens con diferente longitud.
test("CSRF rechaza tokens de distinta longitud", () => {
  const res = response();

  requireCsrf(
    {
      headers: { cookie: `${CSRF_COOKIE_NAME}=token` },
      get: () => "otro-token",
    },
    res,
    () => {
      assert.fail("No debería continuar");
    },
  );

  assert.equal(res.statusCode, 403);
});

// Comprueba que los caracteres especiales no provocan excepciones.
test("CSRF rechaza tokens con distinta longitud en bytes sin lanzar excepciones", () => {
  const res = response();

  assert.doesNotThrow(() => {
    requireCsrf(
      {
        headers: { cookie: `${CSRF_COOKIE_NAME}=t%C3%B3ken` },
        get: () => "token",
      },
      res,
      () => {
        assert.fail("No debería continuar");
      },
    );
  });

  assert.equal(res.statusCode, 403);
});

// Rechaza cabeceras que no son cadenas de texto.
test("CSRF rechaza una cabecera con tipo de dato incorrecto", () => {
  const res = response();

  requireCsrf(
    {
      headers: { cookie: `${CSRF_COOKIE_NAME}=token` },
      get: () => ["token"],
    },
    res,
    () => {
      assert.fail("No debería continuar");
    },
  );

  assert.equal(res.statusCode, 403);
});
