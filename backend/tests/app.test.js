// ======================================================
// BLOQUE 1: IMPORTACIONES
// ======================================================

// Importamos el ejecutor de pruebas de Node.js.
import { test, after } from "node:test";

// Importamos las herramientas de comprobación.
import assert from "node:assert/strict";

// Importamos Supertest para realizar peticiones HTTP.
import request from "supertest";

// ======================================================
// BLOQUE 2: CONFIGURACIÓN DEL ENTORNO DE PRUEBAS
// ======================================================

// Configuramos un entorno independiente de producción.
process.env.NODE_ENV = "test";

// Utilizamos una URL ficticia sin acceder a Neon.
process.env.DATABASE_URL =
  "postgresql://test:test@127.0.0.1:5432/trainflow_test";

// Importamos la aplicación después de configurar el entorno.
const { default: app } = await import("../src/app.js");

// Importamos la instancia de Sequelize.
const { sequelize } = await import("../src/config/database.js");

// Cerramos Sequelize al finalizar todas las pruebas.
after(async () => {
  await sequelize.close();
});

// ======================================================
// BLOQUE 3: PRUEBA DEL ESTADO DE LA API
// ======================================================

test("GET /api/health - Devuelve el estado de la API", async () => {
  // Realizamos la petición HTTP.
  const response = await request(app).get("/api/health");

  // Comprobamos el código de respuesta.
  assert.equal(response.status, 200);

  // Comprobamos el estado devuelto por la API.
  assert.equal(response.body.status, "ok");
});

// ======================================================
// BLOQUE 4: VALIDACIÓN DEL IDENTIFICADOR DEL PLAN
// ======================================================

test("GET /api/plans/:id - Rechaza un UUID incorrecto", async () => {
  // Enviamos un identificador no válido.
  const response = await request(app).get("/api/plans/123");

  // Comprobamos que la petición sea rechazada.
  assert.equal(response.status, 400);
});

// ======================================================
// BLOQUE 5: VALIDACIÓN DE LA CREACIÓN DE PLANES
// ======================================================

test("POST /api/plans - Rechaza parámetros incorrectos", async () => {
  // Enviamos parámetros que no admite nuestro generador.
  const response = await request(app)
    .post("/api/plans")
    .send({
      gender: "invalid",
      goal: "invalid",
      days_per_cycle: 7,
      session_minutes: 15,
    });

  // Comprobamos que la validación rechace la petición.
  assert.equal(response.status, 400);
});

// ======================================================
// BLOQUE 6: VALIDACIÓN DEL REGISTRO DE SERIES
// ======================================================

test("POST /api/workout-exercises/:id/sets - Rechaza un RPE incorrecto", async () => {
  // Enviamos una serie con un RPE fuera del rango permitido.
  const response = await request(app)
    .post(
      "/api/workout-exercises/bbad7729-f6cf-454d-9cfb-51fd8c7f6a10/sets",
    )
    .send({
      session_uuid: "df720a5d-a815-4a6c-adb2-18146ccfb5ad",
      set_number: 1,
      weight_kg: 20,
      reps: 10,
      rpe: 15,
    });

  // Comprobamos que la serie no pueda registrarse.
  assert.equal(response.status, 400);
});