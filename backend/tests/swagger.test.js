import { test } from "node:test";
import assert from "node:assert/strict";
import SwaggerParser from "@apidevtools/swagger-parser";

import swaggerSpec from "../src/config/swagger.js";

// 1. Validamos la especificación completa de OpenAPI.
test("Swagger genera una especificación OpenAPI 3.0.3 válida", async () => {
  assert.equal(swaggerSpec.openapi, "3.0.3");

  await assert.doesNotReject(
    SwaggerParser.validate(structuredClone(swaggerSpec)),
  );
});

// 2. Evitamos introducir propiedades incorrectas dentro de paths.
test("Swagger contiene únicamente rutas válidas dentro de paths", () => {
  const paths = Object.keys(swaggerSpec.paths);

  assert.ok(paths.length > 0);

  assert.ok(paths.every((path) => path.startsWith("/")));
});

// 3. Comprobamos los endpoints de autenticación.
test("Swagger documenta los cinco endpoints de autenticación", () => {
  const endpoints = [
    ["/api/auth/register", "post"],
    ["/api/auth/login", "post"],
    ["/api/auth/refresh", "post"],
    ["/api/auth/logout", "post"],
    ["/api/auth/me", "get"],
  ];

  for (const [path, method] of endpoints) {
    assert.ok(
      swaggerSpec.paths[path]?.[method],
      `Falta documentar ${method.toUpperCase()} ${path}`,
    );
  }
});

// 4. Validamos la autenticación mediante cookies.
test("Swagger documenta la autenticación mediante cookie de acceso", () => {
  const cookieAuth = swaggerSpec.components.securitySchemes.cookieAuth;

  assert.equal(cookieAuth.type, "apiKey");
  assert.equal(cookieAuth.in, "cookie");
  assert.equal(cookieAuth.name, "trainflow_access");

  assert.deepEqual(swaggerSpec.paths["/api/auth/me"].get.security, [
    { cookieAuth: [] },
  ]);
});

// 5. Comprobamos que no documentamos rutas temporales.
test("Swagger no expone la ruta temporal de administración", () => {
  assert.equal(swaggerSpec.paths["/api/auth/admin-test"], undefined);
});
