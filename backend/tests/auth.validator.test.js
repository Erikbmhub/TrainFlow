import assert from "node:assert/strict";
import { test } from "node:test";

import { validateRegistration } from "../src/validators/auth.validator.ts";

const validInput = {
  username: "Erik_2026",
  email: "  ERIK@EXAMPLE.COM  ",
  password: "Abcdef12",
};

test("normaliza el correo y selecciona solo los campos de registro", async () => {
  const requestBody = { ...validInput, role: "admin", subscription_type: "premium" };
  const result = await validateRegistration(requestBody);

  assert.deepEqual(result, {
    ok: true,
    data: { ...validInput, email: "erik@example.com" },
  });
  assert.equal(requestBody.email, validInput.email);
});

test("acepta contraseñas de 8 a 20 caracteres, incluidos caracteres Unicode", async () => {
  for (const password of ["🔒".repeat(8), "🔒".repeat(20)]) {
    const result = await validateRegistration({ ...validInput, password });
    assert.equal(result.ok, true);
    assert.equal(result.data.password, password);
  }
});

test("rechaza contraseñas fuera de los límites o con espacios en blanco, sin devolver su valor", async () => {
  for (const password of ["Abcdef1", "A".repeat(21), "Abc def12", "Abc\tdef12", "Abcdef12\n", "Abc\u0085def12"]) {
    const result = await validateRegistration({ ...validInput, password });
    assert.equal(result.ok, false);
    assert.deepEqual(Object.keys(result.errors[0]), ["field", "message"]);
    assert.equal(result.errors[0].field, "password");
  }
});

test("rechaza objetos incompletos y tipos incorrectos", async () => {
  for (const body of [{}, { username: 123, email: [], password: ["Abcdef12"] }]) {
    const result = await validateRegistration(body);
    assert.equal(result.ok, false);
    assert.deepEqual(result.errors.map(({ field }) => field).sort(), ["email", "password", "username"]);
  }

  for (const body of [null, [], "texto"]) {
    const result = await validateRegistration(body);
    assert.equal(result.ok, false);
    assert.equal(result.errors[0].field, "body");
  }
});

test("rechaza un nickname inválido y un correo mal formado", async () => {
  for (const username of ["AB123", "Erik\n", "Érik", "Abc1234567890"]) {
    const result = await validateRegistration({ ...validInput, username, email: "sin-arroba" });
    assert.equal(result.ok, false);
    assert.deepEqual(result.errors.map(({ field }) => field).sort(), ["email", "username"]);
  }
});
