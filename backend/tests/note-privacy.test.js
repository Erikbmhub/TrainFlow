import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { OFFLINE_DATABASE_URL } from "./helpers/test-database-urls.js";
import { handleNoteBodyError } from "../src/middlewares/note-privacy.middleware.ts";

process.env.NODE_ENV = "test";
process.env.DATABASE_URL = OFFLINE_DATABASE_URL;
const { default: app } = await import("../src/app.js");

const note = "/api/workout-sessions/private-session/exercises/private-exercise/note";
const invalid = { code: "INVALID_NOTE", message: "Cuerpo no válido." };

test("Los errores sin tipo se propagan intactos al siguiente manejador", t => {
  const error = new Error("untyped");
  const next = t.mock.fn();
  handleNoteBodyError(error, {}, {}, next);
  assert.equal(next.mock.callCount(), 1);
  assert.equal(next.mock.calls[0].arguments[0], error);
});

// Capturar la salida real de Morgan y los errores de Express en este proceso de prueba.
async function observe(t, httpRequest) {
  let output = "";
  function capture(stream) {
    const write = stream.write.bind(stream);
    return t.mock.method(stream, "write", (chunk, ...args) => {
      // node:test transmite sus resultados como mensajes binarios.
      if (typeof chunk !== "string") return write(chunk, ...args);
      output += chunk;
      return true;
    });
  }
  const stdout = capture(process.stdout);
  const stderr = capture(process.stderr);
  try {
    await httpRequest;
    return output;
  } finally {
    stdout.mock.restore();
    stderr.mock.restore();
  }
}

test("Morgan sigue registrando rutas públicas sin incluir cabeceras privadas", async t => {
  const output = await observe(t, request(app).get("/api/health")
    .set("Cookie", "sample=private-cookie")
    .set("Authorization", "Bearer private-token").expect(200));
  assert.match(output, /GET \/api\/health/);
  assert.doesNotMatch(output, /private-cookie|private-token/);
});

for (const method of ["put", "delete"]) {
  test(`${method} de comentario sin sesión conserva el 401 sin registrar datos`, async t => {
    const url = method === "put" ? note : note.toUpperCase() + "/?key=private-query";
    const output = await observe(t, request(app)[method](url)
      .set("Cookie", "sample=private-cookie")
      .send({ text: "private-comment" })
      .expect(401, { message: "Autenticación requerida." }));
    assert.equal(output, "");
  });
}

test("JSON incompleto de comentario devuelve 400 sin revelar fragmentos", async t => {
  const output = await observe(t, request(app).put(note + "?key=private-query")
    .type("json").send('{"text":"private-comment"').expect(400, invalid));
  assert.equal(output, "");
});

test("JSON excesivo de comentario conserva el 413 y la respuesta genérica", async t => {
  const output = await observe(t, request(app).put(note)
    .send({ text: "private-comment".repeat(8000) }).expect(413, invalid));
  assert.equal(output, "");
});

test("El límite del parser de formularios también protege los comentarios", async t => {
  const output = await observe(t, request(app).put(note)
    .type("form").send("text=private-comment&".repeat(1001)).expect(413, invalid));
  assert.equal(output, "");
});
