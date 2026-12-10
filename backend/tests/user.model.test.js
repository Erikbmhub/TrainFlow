// Importamos el ejecutor de pruebas de Node.js.
import { test } from "node:test";

// Importamos las herramientas de comprobación.
import assert from "node:assert/strict";

// Importamos el modelo de usuarios.
import User from "../src/models/user.model.js";

// ========================================
// DATOS DE PRUEBA
// ========================================

const validUserData = {
  username: "Erik_2026",
  email: "erik@example.com",
  password_hash: "hash_de_prueba",
};

// ========================================
// VALIDACIONES DE USERNAME
// ========================================

const validUsernames = [
  "Erik_2026",
  "ERIK",
  "Erik-Martin",
  "A1B2C3",
  "Abc",
  "Abc123456789",
];

const invalidUsernames = [
  "AB123",
  "123456",
  "Erik@2026",
  "Erik Martin",
  "ErikMartin123",
  "Erik.123",
  "Erik!",
  "",
];

// Comprobamos los nombres válidos.
for (const username of validUsernames) {
  test(`Username válido: ${username}`, async () => {
    const user = User.build({
      ...validUserData,
      username,
    });

    await assert.doesNotReject(user.validate());
  });
}

// Comprobamos los nombres incorrectos.
for (const username of invalidUsernames) {
  test(`Username inválido: ${username}`, async () => {
    const user = User.build({
      ...validUserData,
      username,
    });

    await assert.rejects(user.validate(), {
      name: "SequelizeValidationError",
    });
  });
}

// ========================================
// VALIDACIONES DE EMAIL
// ========================================

test("Normaliza el correo electrónico", () => {
  const user = User.build({
    ...validUserData,
    email: "  ERIK@EXAMPLE.COM  ",
  });

  assert.equal(user.email, "erik@example.com");
});

test("Rechaza un correo electrónico inválido", async () => {
  const user = User.build({
    ...validUserData,
    email: "correo-incorrecto",
  });

  await assert.rejects(user.validate(), {
    name: "SequelizeValidationError",
  });
});

// ========================================
// VALORES PREDETERMINADOS
// ========================================

test("Asigna correctamente los valores predeterminados", () => {
  const user = User.build(validUserData);

  assert.equal(user.role, "user");
  assert.equal(user.subscription_type, "free");
  assert.equal(user.is_active, true);
  assert.equal(user.email_verified, false);
  assert.equal(user.profile_image_url, null);
});

// ========================================
// ROLES Y SUSCRIPCIONES
// ========================================

test("Rechaza un rol no permitido", async () => {
  const user = User.build({
    ...validUserData,
    role: "superadmin",
  });

  await assert.rejects(user.validate(), {
    name: "SequelizeValidationError",
  });
});

test("Rechaza una suscripción no permitida", async () => {
  const user = User.build({
    ...validUserData,
    subscription_type: "gold",
  });

  await assert.rejects(user.validate(), {
    name: "SequelizeValidationError",
  });
});

// ========================================
// FOTOGRAFÍA DE PERFIL
// ========================================

test("Permite usuarios sin fotografía", async () => {
  const user = User.build({
    ...validUserData,
    profile_image_url: null,
  });

  await assert.doesNotReject(user.validate());
});

test("Permite una URL de fotografía válida", async () => {
  const user = User.build({
    ...validUserData,
    profile_image_url: "https://example.com/avatar.webp",
  });

  await assert.doesNotReject(user.validate());
});

test("Rechaza una URL de fotografía inválida", async () => {
  const user = User.build({
    ...validUserData,
    profile_image_url: "imagen-incorrecta",
  });

  await assert.rejects(user.validate(), {
    name: "SequelizeValidationError",
  });
});

// ========================================
// SERIALIZACIÓN SEGURA
// ========================================

test("toJSON excluye los atributos sensibles", () => {
  const user = User.build({
    ...validUserData,
    google_id: "google_id_de_prueba",
  });

  const result = user.toJSON();

  assert.equal("password_hash" in result, false);
  assert.equal("google_id" in result, false);

  // Comprobamos que el hash original sigue disponible.
  assert.equal(user.password_hash, "hash_de_prueba");
});

test("JSON.stringify excluye los atributos sensibles", () => {
  const user = User.build({
    ...validUserData,
    google_id: "google_id_de_prueba",
  });

  const result = JSON.parse(JSON.stringify(user));

  assert.equal("password_hash" in result, false);
  assert.equal("google_id" in result, false);
});