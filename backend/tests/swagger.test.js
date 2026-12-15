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

test("TF-023 documenta las ejecuciones, la identidad y el CSRF en escrituras", () => {
  const path = "/api/workout-sessions/{workoutSessionId}";
  for (const [url, method] of [["/api/workouts/{id}/sessions", "post"], [path, "get"],
    [path + "/finish", "post"], [path + "/discard", "post"]]) {
    const operation = swaggerSpec.paths[url][method];
    assert.deepEqual(operation.security, [{ cookieAuth: [] }]);
    const refs = operation.parameters.map(p => p.$ref);
    assert.ok(refs.includes("#/components/parameters/ExpectedUserId"));
    assert.ok(operation.responses["409"]);
    if (method === "post") {
      assert.ok(refs.includes("#/components/parameters/CsrfToken"));
      assert.ok(refs.includes("#/components/parameters/CsrfCookie"));
      assert.equal(operation.requestBody.content["application/json"].schema.additionalProperties, false);
    }
  }
});

test("El contrato de series distingue límite, huecos y duplicados", () => {
  const { responses } = swaggerSpec.paths["/api/workout-exercises/{id}/sets"].post;
  const codes = status => responses[status].content["application/json"].schema.anyOf
    .flatMap(schema => schema.properties?.code?.enum ?? []);
  assert.ok(codes(400).includes("EXTRA_SET_LIMIT_REACHED"));
  for (const code of ["PLANNED_SETS_INCOMPLETE", "INVALID_EXTRA_SET_NUMBER", "SET_ALREADY_EXISTS"])
    assert.ok(codes(409).includes(code));
  assert.ok(swaggerSpec.components.schemas.RegisterSet.required.includes("rpe"));
});

test("Correcciones de series: versión, autorización, CSRF y lista cerrada", () => {
  const { patch, delete: remove } = swaggerSpec.paths["/api/exercise-history/{id}"];
  for (const route of [patch, remove]) {
    assert.deepEqual(route.security, [{ cookieAuth: [] }]);
    for (const key of ["CsrfCookie", "CsrfToken", "ExpectedUserId"])
      assert.ok(route.parameters.some(p => p.$ref?.endsWith("/" + key)));
    assert.ok(route.responses["409"]);
    assert.equal(Boolean(route.parameters.find(p => p.name === "expectedVersion").required), route === patch);
  }
  assert.ok(remove.responses["204"]);
  const schema = patch.requestBody.content["application/json"].schema;
  assert.equal(schema.additionalProperties, false);
  assert.deepEqual(Object.keys(schema.properties).sort(), ["distance_meters", "duration_seconds", "reps", "rpe", "weight_kg"]);
});

test("Comentarios privados con versión obligatoria y texto acotado", () => {
  const path = swaggerSpec.paths["/api/workout-sessions/{workoutSessionId}/exercises/{workoutExerciseId}/note"];
  for (const action of [path.put, path.delete]) {
    assert.deepEqual(action.security, [{ cookieAuth: [] }]);
    assert.ok(action.parameters.find(p => p.name === "expectedVersion").required);
    for (const key of ["CsrfCookie", "CsrfToken", "ExpectedUserId"])
      assert.ok(action.parameters.some(p => p.$ref?.endsWith("/" + key)));
  }
  assert.equal(path.put.requestBody.content["application/json"].schema.properties.comment.maxLength, 1000);
  assert.ok(path.delete.responses["204"]);
  assert.ok(swaggerSpec.components.schemas.SessionProgress.properties.notes);
});

test("Referencias agrupadas con dos fechas y clasificación histórica", () => {
  const route = swaggerSpec.paths["/api/workouts/{id}/references"].get;
  assert.deepEqual(route.security, [{ cookieAuth: [] }]);
  assert.ok(route.parameters.some(p => p.$ref?.endsWith("/ExpectedUserId")));
  assert.ok(route.responses["404"] && route.responses["409"]);
  const schema = route.responses["200"].content["application/json"].schema;
  assert.equal(schema.additionalProperties.$ref, "#/components/schemas/WorkoutReference");
  const fields = swaggerSpec.components.schemas.WorkoutReference.properties;
  assert.ok(fields.setsFinishedAt.nullable && fields.commentFinishedAt.nullable);
  assert.ok(fields.sets.items.required.includes("additional"));
});
