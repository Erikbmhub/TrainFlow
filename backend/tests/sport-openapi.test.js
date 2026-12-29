import test from "node:test";
import assert from "node:assert/strict";
import SwaggerParser from "@apidevtools/swagger-parser";
import swaggerSpec from "../src/config/swagger.js";

const { paths } = await SwaggerParser.dereference(structuredClone(swaggerSpec));
const session = "/api/workout-sessions/{workoutSessionId}";
const note = session + "/exercises/{workoutExerciseId}/note";
const references = "/api/workouts/{id}/references";
const history = "/api/exercise-history/{id}";
const identity = "SESSION_IDENTITY_CHANGED";
const missing = { 404: ["NOT_FOUND"] };
const version = ["SESSION_VERSION_CONFLICT", "PLAN_NOT_ACTIVE"];
const noteErrors = {
  ...missing, 400: ["INVALID_NOTE"], 413: ["INVALID_NOTE"],
  409: [...version, "SESSION_CLOSED"],
};
const closing = [...version, "SESSION_CLOSED", "DAY_MISMATCH"];

// Expectativas de la interfaz pública independientes del mapa interno de SportError.
// Todas las operaciones deportivas pueden recibir un 409 de identidad del middleware.
const contracts = [
  ["post", "/api/plans", [400, 422]],
  ["get", "/api/plans", []],
  ["get", "/api/plans/active", []],
  ["get", "/api/plans/{id}", [400, 404]],
  ["delete", "/api/plans/{id}", [400, 404]],
  ["get", "/api/plans/{id}/progress", [400, 404]],
  ["patch", "/api/plans/{id}/status", [400, 404], { 409: ["PROGRAM_INCOMPLETE", "ACTIVE_SESSION_EXISTS"] }],
  ["get", "/api/workouts/{id}", [400, 404]],
  ["get", "/api/workouts/{id}/progress", [400, 404]],
  ["get", references, [400, 404], missing],
  ["post", "/api/workouts/{id}/sessions", [400, 404], {
    ...missing, 409: ["ACTIVE_SESSION_EXISTS", "SESSION_UUID_CONFLICT", "PLAN_NOT_ACTIVE", "DAY_MISMATCH", "INVALID_PLAN"],
  }],
  ["get", session, [400, 404], missing],
  ["post", session + "/finish", [400, 404], {
    ...missing, 409: [...closing, "PARTIAL_CONFIRMATION_REQUIRED", "EMPTY_SESSION"],
  }],
  ["post", session + "/discard", [400, 404], { ...missing, 409: [...closing, "SESSION_NOT_EMPTY"] }],
  ["put", note, [400, 404, 413], noteErrors],
  ["delete", note, [400, 404, 413], noteErrors],
  ["get", "/api/workout-exercises/{id}", [400, 404]],
  ["post", "/api/workout-exercises/{id}/sets", [400, 404], {
    ...missing, 400: ["INVALID_METRICS", "EXTRA_SET_LIMIT_REACHED"],
    409: ["PLANNED_SETS_INCOMPLETE", "INVALID_EXTRA_SET_NUMBER", "SET_ALREADY_EXISTS",
      "PLAN_NOT_ACTIVE", "SESSION_CLOSED", "SESSION_UUID_CONFLICT"],
  }],
  ["get", "/api/workout-exercises/{id}/history", [400, 404]],
  ["get", "/api/exercises/{id}/history", [400, 404]],
  ["patch", history, [400, 404], {
    ...missing, 400: ["INVALID_METRICS"], 409: [...version, "SESSION_CLOSED", "SESSION_UUID_CONFLICT"],
  }],
  ["delete", history, [400, 404], { ...missing, 409: [...version, "SESSION_UUID_CONFLICT"] }],
];

function publicCodes(schema) {
  const variants = schema.anyOf ?? schema.oneOf ?? schema.allOf;
  if (variants) return variants.flatMap(publicCodes);
  if (!schema.properties?.code) return [];
  assert.ok(schema.required.includes("message") && schema.required.includes("code"));
  assert.ok(Array.isArray(schema.properties.code.enum));
  return schema.properties.code.enum;
}

for (const [method, path, extraStatuses, codes = {}] of contracts) {
  test("OpenAPI: estados y códigos de " + method + " " + path, () => {
    const { responses } = paths[path][method];
    const statuses = Object.keys(responses).map(Number).filter(n => n >= 400);
    assert.deepEqual(statuses, [...extraStatuses, 401, 403, 409, 500].sort());
    for (const status of statuses) {
      const { schema } = responses[status].content["application/json"];
      const expected = [...(codes[status] ?? [])];
      if (status === 409) expected.push(identity);
      assert.deepEqual(publicCodes(schema).sort(), expected.sort(), String(status));
    }
  });
}

test("Las 22 operaciones deportivas V1 y la previsualización local están documentadas", () => {
  const actual = Object.entries(paths)
    .filter(([path]) => !path.startsWith("/api/auth/") && path !== "/api/health")
    .flatMap(([path, item]) => Object.keys(item).filter(key => item[key].responses).map(key => key + " " + path));
  const previewPath = "/api/sport/v2/preview";
  assert.equal(actual.length, 23);
  assert.deepEqual(actual.sort(), [...contracts.map(([method, path]) => method + " " + path), "post " + previewPath].sort());
  const preview = paths[previewPath].post;
  assert.deepEqual(preview.security, [{ cookieAuth: [] }]);
  assert.deepEqual(Object.keys(preview.responses).map(Number), [200, 400, 401, 403, 404, 409, 413, 415, 429, 500, 503]);
  const spec = JSON.stringify(swaggerSpec);
  for (const code of ["PLAN_NOT_FOUND", "ACTIVE_PLAN_EXISTS", "PLAN_STATUS_CHANGE_NOT_ALLOWED",
    "WORKOUT_NOT_FOUND", "WORKOUT_EXERCISE_NOT_FOUND", "EXERCISE_NOT_FOUND",
    "EXERCISE_HISTORY_NOT_FOUND", "TEMPLATE_INCOMPATIBLE"]) {
    assert.ok(!spec.includes(code), code);
  }
});

test("Los ejemplos de notas distinguen validación, parser, tamaño y conflicto de versión", () => {
  for (const method of ["put", "delete"]) {
    const json = status => paths[note][method].responses[status].content["application/json"];
    const parser = { code: "INVALID_NOTE", message: "Cuerpo no válido." };
    assert.deepEqual(json(400).examples.comment.value, { code: "INVALID_NOTE", message: "Comentario no válido." });
    assert.deepEqual(json(400).examples.parser.value, parser);
    assert.deepEqual(json(413).example, parser);
    assert.deepEqual(json(409).example, {
      code: "SESSION_VERSION_CONFLICT", message: "Actualiza la ejecución antes de continuar.",
    });
    assert.deepEqual(json(500).example, { message: "Error al gestionar la ejecución deportiva." });
  }
});

test("Las referencias conservan Cache-Control al consultar y al fallar dentro del controlador", () => {
  for (const status of [200, 404, 500]) {
    const header = paths[references].get.responses[status].headers["Cache-Control"];
    assert.deepEqual(header.schema.enum, ["private, no-store"]);
  }
});
