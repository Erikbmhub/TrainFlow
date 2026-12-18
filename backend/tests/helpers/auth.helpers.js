import { before, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import request from "supertest";

import { sequelize } from "../../src/config/database.js";

// ========================================
// PROTECCIÓN DEL ENTORNO
// ========================================

const DEVELOPMENT_HOST =
  "ep-noisy-butterfly-bgapsdet.c-9.eu-central-1.aws.neon.tech";

const databaseUrl = new URL(process.env.DATABASE_URL);

if (process.env.TF023_DISPOSABLE) {
  const { verifyDisposable } = await import("../helpers/disposable.js");
  await verifyDisposable(sequelize);
} else if (
  databaseUrl.hostname !== DEVELOPMENT_HOST ||
  process.env.NODE_ENV === "production"
) {
  throw new Error(
    "Operación bloqueada: los tests solo pueden ejecutarse en development.",
  );
}

process.env.NODE_ENV = "test";

const { default: app } = await import("../../src/app.js");

before(async () => {
  const response = await request(app).get("/api/health");
  assert.equal(response.status, 200);
  assert.equal(response.body.status, "ok");
});

after(() => sequelize.close());

const { User, UserSession } = await import("../../src/models/associations.js");

const { hashPassword, getJwtSecret, AUTH_COOKIE_NAME, REFRESH_COOKIE_NAME } =
  await import("../../src/services/auth.service.js");

const { CSRF_COOKIE_NAME } =
  await import("../../src/middlewares/csrf.middleware.js");

// ========================================
// USUARIOS TEMPORALES
// ========================================

const TEST_PASSWORD = "Prueba2026!";

async function withTestUser(callback) {
  const uniqueId = randomUUID().replace(/-/g, "").slice(0, 8);

  const user = await User.create({
    username: `Tst${uniqueId}`,
    email: `test-${uniqueId}@example.com`,
    password_hash: await hashPassword(TEST_PASSWORD),
    role: "user",
    subscription_type: "free",
    is_active: true,
  });

  try {
    await callback(user);
  } finally {
    // Eliminamos exclusivamente los datos del usuario de prueba.
    await UserSession.destroy({
      where: { user_id: user.id },
    });

    await User.destroy({
      where: { id: user.id },
    });
  }
}

// ========================================
// GESTIÓN DE COOKIES
// ========================================

function getCookie(response, name) {
  const cookies = response.headers["set-cookie"] ?? [];

  const cookie = cookies.find((value) => value.startsWith(`${name}=`));

  assert.ok(cookie, `No se recibió la cookie ${name}`);

  return cookie.split(";")[0];
}

function getCookieValue(cookie) {
  return decodeURIComponent(cookie.slice(cookie.indexOf("=") + 1));
}

async function loginUser(user) {
  const response = await request(app).post("/api/auth/login").send({
    identifier: user.username,
    password: TEST_PASSWORD,
  });

  assert.equal(response.status, 200);

  const access = getCookie(response, AUTH_COOKIE_NAME);
  const refresh = getCookie(response, REFRESH_COOKIE_NAME);
  const csrf = getCookie(response, CSRF_COOKIE_NAME);

  return {
    access,
    refresh,
    csrf,
    csrfToken: getCookieValue(csrf),
    cookies: [access, refresh, csrf].join("; "),
  };
}

export {
  app, UserSession, AUTH_COOKIE_NAME, REFRESH_COOKIE_NAME, CSRF_COOKIE_NAME,
  withTestUser, loginUser, getCookie, getCookieValue,
  User, TEST_PASSWORD, getJwtSecret,
};
