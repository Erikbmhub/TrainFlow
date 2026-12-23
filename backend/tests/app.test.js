// ======================================================
// BLOQUE 1: IMPORTACIONES
// ======================================================

// Importamos el ejecutor de pruebas de Node.js.
import { test, after } from "node:test";

// Importamos las herramientas de comprobación.
import assert from "node:assert/strict";

// Importamos Supertest para realizar peticiones HTTP.
import request from "supertest";
import { LOCAL_TEST_DATABASE_URL } from "./helpers/test-database-urls.js";

// ======================================================
// BLOQUE 2: CONFIGURACIÓN DEL ENTORNO DE PRUEBAS
// ======================================================

// Configuramos un entorno independiente de producción.
process.env.NODE_ENV = "test";

// Configuramos la URL local antes de importar la aplicación.
process.env.DATABASE_URL = LOCAL_TEST_DATABASE_URL;

// Importamos la aplicación después de configurar el entorno.
const { default: app } = await import("../src/app.js");

// Importamos la instancia de Sequelize.
const { sequelize } = await import("../src/config/database.js");

// Cerramos Sequelize al finalizar todas las pruebas.
after(() => sequelize.close());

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
// BLOQUE 4: PROTECCIÓN DE LAS RUTAS DE PLANES
// ======================================================

// Definimos un identificador ficticio con formato UUID válido.
const testId = "bbad7729-f6cf-454d-9cfb-51fd8c7f6a10";

// Definimos las rutas protegidas de gestión de planes.
const planRoutes = [
  ["post", "/api/plans"],
  ["get", "/api/plans"],
  ["get", "/api/plans/active"],
  ["get", `/api/plans/${testId}`],
  ["patch", `/api/plans/${testId}/status`],
  ["get", `/api/plans/${testId}/progress`],
  ["delete", `/api/plans/${testId}`],
];

// Comprobamos que todas las rutas requieren autenticación.
for (const [method, path] of planRoutes) {
  test(`${method.toUpperCase()} ${path} - Requiere autenticación`, async () => {
    // Realizamos la petición sin credenciales.
    const response = await request(app)[method](path);

    // Comprobamos que el acceso no autorizado sea rechazado.
    assert.equal(response.status, 401);
  });
}

// ======================================================
// BLOQUE 5: PROTECCIÓN DE LAS RUTAS DE ENTRENAMIENTOS
// ======================================================

// Definimos las rutas protegidas de entrenamientos e historial.
const workoutRoutes = [
  ["post", `/api/workouts/${testId}/sessions`],
  ["get", `/api/workout-sessions/${testId}`],
  ["post", `/api/workout-sessions/${testId}/finish`],
  ["post", `/api/workout-sessions/${testId}/discard`],
  ["get", `/api/workouts/${testId}`],
  ["get", `/api/workouts/${testId}/progress`],
  ["get", `/api/workout-exercises/${testId}`],
  ["post", `/api/workout-exercises/${testId}/sets`],
  ["get", `/api/workout-exercises/${testId}/history`],
  ["get", `/api/exercises/${testId}/history`],
  ["delete", `/api/exercise-history/${testId}`],
];

// Comprobamos que todas las rutas requieren autenticación.
for (const [method, path] of workoutRoutes) {
  test(`${method.toUpperCase()} ${path} - Requiere autenticación`, async () => {
    // Realizamos la petición sin credenciales.
    const response = await request(app)[method](path);

    // Comprobamos que el acceso no autorizado sea rechazado.
    assert.equal(response.status, 401);
  });
}
