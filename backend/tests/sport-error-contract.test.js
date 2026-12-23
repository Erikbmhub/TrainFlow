import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { DatabaseError, UniqueConstraintError } from "sequelize";
import request from "supertest";
import catalog from "../src/data/catalog/exercises.json" with { type: "json" };
import { OFFLINE_DATABASE_URL } from "./helpers/test-database-urls.js";

process.env.NODE_ENV = "test";
process.env.DATABASE_URL = OFFLINE_DATABASE_URL;
process.env.JWT_SECRET = randomUUID();

const { default: app } = await import("../src/app.js");
const { sequelize } = await import("../src/config/database.js");
const { User, UserSession, TrainingPlan, Workout, WorkoutExercise, Exercise,
  WorkoutSession, ExerciseHistory, ExerciseSessionNote } = await import("../src/models/associations.js");
const { AUTH_COOKIE_NAME, createAccessToken } = await import("../src/services/auth.service.js");
const { CSRF_COOKIE_NAME } = await import("../src/middlewares/csrf.middleware.js");

const owner = randomUUID();
const other = randomUUID();
const planId = randomUUID();
const workoutId = randomUUID();
const exerciseId = randomUUID();
const sessionId = randomUUID();
const uuid = randomUUID();
const csrf = randomUUID();
const privateText = randomUUID();
const internal = "SELECT private_column FROM private_table";
const plan = "/api/plans/" + planId;
const workout = "/api/workouts/" + workoutId;
const exercise = "/api/workout-exercises/" + exerciseId;
const history = "/api/exercise-history/" + randomUUID();
const session = "/api/workout-sessions/" + sessionId;
const note = session + "/exercises/" + exerciseId + "/note?expectedVersion=1";
const globalHistory = "/api/exercises/" + randomUUID() + "/history";
const parameters = { gender: "male", goal: "strength", days_per_cycle: 3, session_minutes: 60 };
const set = { session_uuid: uuid, set_number: 1, rpe: 7, reps: 8 };
const finish = { expectedVersion: "1", confirmPartial: false };
const missing = { code: "NOT_FOUND", message: "Recurso deportivo no encontrado." };
const duplicate = { code: "SET_ALREADY_EXISTS", message: "Esta serie ya está registrada." };
const activePlan = { message: "Ya existe un plan de entrenamiento activo." };
const token = createAccessToken({ id: owner, username: "Demo", role: "admin" }, randomUUID());

function routeLabel(url) {
  return url.replace(/[a-f0-9-]{36}/g, ":id");
}

function send(method, url) {
  return request(app)[method](url)
    .set("Cookie", AUTH_COOKIE_NAME + "=" + token + "; " + CSRF_COOKIE_NAME + "=" + csrf)
    .set("x-csrf-token", csrf);
}

// En cada petición se ejecutan middleware, controlador y servicio reales.
beforeEach(t => {
  // Morgan y console escriben texto. Dejar pasar los eventos binarios de node:test.
  let logs = "";
  for (const stream of [process.stdout, process.stderr]) {
    const write = stream.write.bind(stream);
    t.mock.method(stream, "write", (chunk, ...args) => {
      if (typeof chunk !== "string") return write(chunk, ...args);
      logs += chunk;
      return true;
    });
  }
  t.after(() => {
    for (const marker of [privateText, internal, csrf, token, "/note", "SequelizeDatabaseError",
      "SequelizeUniqueConstraintError", "training_plans_user_active_idx", "eh_session_slot_uq"]) {
      assert.ok(!logs.includes(marker), "Dato protegido en los registros de aplicación");
    }
  });
  const connection = t.mock.method(sequelize.connectionManager, "getConnection", async () => {
    throw new Error("Conexión prohibida en las pruebas de contrato");
  });
  t.after(() => assert.equal(connection.mock.callCount(), 0));
  // Ejecutar el callback con o sin opciones. No se simulan bloqueos ni rollback.
  t.mock.method(sequelize, "transaction", async (...args) => args.at(-1)({ LOCK: { UPDATE: "UPDATE" } }));
  t.mock.method(UserSession, "findOne", async ({ where }) => UserSession.build({ id: where.id }));
  t.mock.method(User, "findByPk", async id => User.build({
    id, username: "Demo", role: "admin", subscription_type: "free", is_active: true,
  }));
});

async function expectJson(req, status, body) {
  const response = await req.expect(status).expect("Content-Type", "application/json; charset=utf-8");
  assert.deepEqual(response.body, body);
  assert.equal(response.headers["set-cookie"], undefined);
  for (const marker of [privateText, internal, csrf, token]) {
    assert.ok(!JSON.stringify(response.headers).includes(marker), "Dato protegido en cabeceras");
  }
  return response;
}

function unique(constraint) {
  return new UniqueConstraintError({
    parent: Object.assign(new Error(privateText), { constraint, code: "23505", sql: internal }),
  });
}

test("Sin autenticación se registra el GET de control y se devuelve 401", async () => {
  await expectJson(request(app).get("/api/plans/active"), 401, { message: "Autenticación requerida." });
  assert.ok(process.stdout.write.mock.calls.some(call =>
    String(call.arguments[0]).includes("GET /api/plans/active")));
});

test("El cambio de identidad y el CSRF se resuelven antes de consultar el plan", async t => {
  const lookup = t.mock.method(TrainingPlan, "findOne", async () => null);
  await expectJson(send("get", plan).set("x-expected-user-id", other), 409, {
    code: "SESSION_IDENTITY_CHANGED", message: "La identidad de la sesión ha cambiado.",
  });
  await expectJson(send("delete", plan).unset("x-csrf-token"), 403, { message: "Token CSRF no válido." });
  assert.equal(lookup.mock.callCount(), 0);
});

test("Sin plan activo se conserva HTTP 200 con null", async t => {
  t.mock.method(TrainingPlan, "findOne", async () => null);
  await expectJson(send("get", "/api/plans/active"), 200, null);
});

test("Un catálogo vacío produce TemplateError y 422 sin código", async t => {
  t.mock.method(Exercise, "findAll", async () => []);
  await expectJson(send("post", "/api/plans").send(parameters), 422, {
    message: "El catálogo de ejercicios está vacío.",
  });
});

for (const conflict of ["consulta", "índice único"]) {
  test("Creación de plan con conflicto por " + conflict + " devuelve el mismo 409", async t => {
    t.mock.method(Exercise, "findAll", async () => catalog.filter(e => e.legacy)
      .map(e => ({ ...e, id: randomUUID() })));
    t.mock.method(TrainingPlan, "findOne", async () => conflict === "consulta" ? { id: planId } : null);
    const insert = t.mock.method(TrainingPlan, "create", async () => {
      throw unique("training_plans_user_active_idx");
    });
    await expectJson(send("post", "/api/plans").send(parameters), 409, activePlan);
    assert.equal(insert.mock.callCount(), conflict === "consulta" ? 0 : 1);
  });
}

for (const [label, current, status, expected] of [
  ["transición inválida", { status: "completed" }, "active", { message: "Cambio de estado no permitido." }],
  ["programa incompleto", { level: "beginner" }, "completed", {
    code: "PROGRAM_INCOMPLETE", message: "El programa se completa al finalizar el ciclo 12.",
  }],
  ["ejecución abierta", {}, "abandoned", {
    code: "ACTIVE_SESSION_EXISTS", message: "Resuelve la ejecución abierta antes de cerrar el plan.",
  }],
  ["reactivación con índice único", { status: "paused" }, "active", activePlan],
]) {
  test("Cambio de estado 409 por " + label, async t => {
    const row = { id: planId, status: "active", ...current,
      async update() { throw unique("training_plans_user_active_idx"); } };
    t.mock.method(TrainingPlan, "findOne", async ({ where }) => where.id ? row : null);
    t.mock.method(WorkoutSession, "findOne", async () => ({ id: sessionId }));
    await expectJson(send("patch", plan + "/status").send({ status }), 409, expected);
  });
}

// El doble reproduce la selección por propietario. Si falta el filtro, devuelve la fila ajena.
for (const [method, url, body] of [
  ["get", plan], ["get", plan + "/progress"], ["delete", plan],
  ["patch", plan + "/status", { status: "paused" }],
  ["get", session], ["put", note, { comment: privateText }], ["delete", note],
]) {
  test(method + " " + routeLabel(url) + " oculta por igual un recurso ajeno o inexistente", async t => {
    const isPlan = url.startsWith(plan);
    const id = isPlan ? planId : sessionId;
    let row = { id, user_id: other, comment: privateText };
    const lookup = t.mock.method(isPlan ? TrainingPlan : WorkoutSession, "findOne", async ({ where }) =>
      !where.user_id || where.user_id === row?.user_id ? row : null);
    for (const resource of [row, null]) {
      row = resource;
      await expectJson(send(method, url).send(body), 404,
        isPlan ? { message: "Plan de entrenamiento no encontrado." } : missing);
      assert.deepEqual(lookup.mock.calls.at(-1).arguments[0].where, { id, user_id: owner });
    }
  });
}

for (const [url, model, message] of [
  [workout, Workout, "Entrenamiento no encontrado."],
  [workout + "/progress", Workout, "Entrenamiento no encontrado."],
  [exercise, WorkoutExercise, "Ejercicio programado no encontrado."],
  [exercise + "/history", WorkoutExercise, "Ejercicio programado no encontrado."],
  [globalHistory, Exercise, "Ejercicio no encontrado."],
]) {
  test("404 sin código en " + routeLabel(url), async t => {
    const lookup = t.mock.method(model, "findByPk", async () => null);
    await expectJson(send("get", url), 404, { message });
    if (model === Exercise) return; // El catálogo es compartido.
    const { include } = lookup.mock.calls[0].arguments[1];
    const joins = model === Workout ? include : include.find(i => i.as === "workout").include;
    assert.equal(joins.find(i => (i.as ?? i.association) === "plan").where.user_id, owner);
  });
}

for (const method of ["patch", "delete"]) {
  test(method + " de historial ajeno conserva 404 sin código", async t => {
    const lookup = t.mock.method(ExerciseHistory, "findOne", async () => null);
    const req = send(method, history + "?expectedVersion=1");
    if (method === "patch") req.send({ reps: 5 });
    await expectJson(req, 404, { message: "Registro del historial no encontrado." });
    const [join] = lookup.mock.calls[0].arguments[0].include;
    assert.equal(join.include[0].include[0].where.user_id, owner);
  });
}

// Datos mínimos para atravesar las comprobaciones reales de plan, ejecución y series.
function execution(t, overrides = {}) {
  const parent = { id: planId, user_id: owner, status: "active", days_per_cycle: 3 };
  const day = { id: workoutId, plan_id: planId, plan: parent, day_number: 1 };
  const slot = { id: exerciseId, workout: day, sets: 2, exercise: { tracking_type: "reps" } };
  const row = { id: sessionId, plan_id: planId, workout_id: workoutId, session_uuid: uuid,
    cycle_number: 1, status: "active", version: "1", getNotes: async () => [],
    getRecords: async () => [], ...overrides };
  t.mock.method(TrainingPlan, "findOne", async () => parent);
  t.mock.method(Workout, "findOne", async () => day);
  t.mock.method(WorkoutExercise, "findByPk", async () => slot);
  t.mock.method(WorkoutExercise, "findOne", async () => slot);
  t.mock.method(WorkoutExercise, "findAll", async () => [slot]);
  t.mock.method(WorkoutSession, "findOne", async () => row);
  return { parent, day, slot };
}

for (const method of ["patch", "delete"]) {
  test("Versión obsoleta en " + method + " de historial conserva el mensaje de la serie", async t => {
    const { slot } = execution(t, { version: "2" });
    t.mock.method(ExerciseHistory, "findOne", async () => ({
      workoutExercise: slot, workout_id: workoutId, workout_session_id: sessionId,
    }));
    const req = send(method, history + "?expectedVersion=1");
    if (method === "patch") req.send({ reps: 6 });
    await expectJson(req, 409, {
      code: "SESSION_VERSION_CONFLICT", message: "El entrenamiento ha cambiado. Revisa la serie.",
    });
  });
}

test("La edición con un campo incompatible conserva el 400 específico del historial", async t => {
  const { slot } = execution(t);
  slot.getExercise = async () => slot.exercise;
  t.mock.method(ExerciseHistory, "findOne", async () => ({
    workoutExercise: slot, workout_id: workoutId, workout_session_id: sessionId, workout_exercise_id: exerciseId,
  }));
  await expectJson(send("patch", history + "?expectedVersion=1").send({ weight_kg: 8 }), 400,
    { code: "INVALID_METRICS", message: "Campo incompatible con este ejercicio." });
});

test("La serie sin ejecución propia conserva 404 con código", async t => {
  execution(t);
  WorkoutSession.findOne.mock.mockImplementation(async () => null);
  await expectJson(send("post", exercise + "/sets").send(set), 404,
    { code: "NOT_FOUND", message: "Ejecución no encontrada." });
  assert.deepEqual(WorkoutSession.findOne.mock.calls[0].arguments[0].where, { session_uuid: uuid, user_id: owner });
});

test("Serie para un ejercicio inaccesible devuelve 404 sin código", async t => {
  t.mock.method(WorkoutExercise, "findByPk", async () => null);
  await expectJson(send("post", exercise + "/sets").send(set), 404,
    { message: "Ejercicio programado no encontrado." });
});

for (const [changes, registered, status, code, message] of [
  [{ reps: null }, [], 400, "INVALID_METRICS", "El campo reps es obligatorio."],
  [{ weight_kg: 15 }, [], 400, "INVALID_METRICS", "El campo weight_kg no es compatible con este ejercicio."],
  [{ set_number: 13 }, [], 400, "EXTRA_SET_LIMIT_REACHED", "Se ha alcanzado el máximo de series adicionales."],
  [{ set_number: 2 }, [1, 2], 409, duplicate.code, duplicate.message],
  [{ set_number: 3 }, [1], 409, "PLANNED_SETS_INCOMPLETE", "Completa las series planificadas antes de añadir otras."],
  [{ set_number: 4 }, [1, 2], 409, "INVALID_EXTRA_SET_NUMBER", "Registra primero la serie adicional pendiente."],
]) {
  test("Registro de series por dominio: " + message, async t => {
    execution(t);
    t.mock.method(ExerciseHistory, "findAll", async () => registered.map(set_number => ({ set_number })));
    await expectJson(send("post", exercise + "/sets").send({ ...set, ...changes }), status, { code, message });
  });
}

test("El índice de serie duplicada devuelve el mismo contrato que el dominio", async t => {
  execution(t);
  const insert = t.mock.method(ExerciseHistory, "create", async () => { throw unique("eh_session_slot_uq"); });
  await expectJson(send("post", exercise + "/sets").send(set), 409, duplicate);
  assert.equal(insert.mock.callCount(), 1);
});

for (const [changes, code, message] of [
  [{ status: "finished" }, "SESSION_CLOSED", "Ejecución cerrada."],
  [{ workout_id: randomUUID() }, "SESSION_UUID_CONFLICT", "El identificador de sesión pertenece a otro entrenamiento."],
]) {
  test("Registro de serie devuelve 409 " + code, async t => {
    execution(t, changes);
    await expectJson(send("post", exercise + "/sets").send(set), 409, { code, message });
  });
}

for (const [target, withNotes, version, code, message] of [
  ["finish", false, "2", "SESSION_VERSION_CONFLICT", "Actualiza el progreso antes de confirmar."],
  ["finish", false, "1", "EMPTY_SESSION", "Puedes descartar la ejecución vacía."],
  ["finish", true, "1", "PARTIAL_CONFIRMATION_REQUIRED", "Confirma el cierre parcial."],
  ["discard", true, "1", "SESSION_NOT_EMPTY", "Hay registros en la ejecución."],
]) {
  test("Cierre devuelve 409 " + code, async t => {
    execution(t, { version, getNotes: async () => withNotes
      ? [{ workout_exercise_id: exerciseId, comment: privateText }] : [] });
    const data = target === "finish" ? finish : { expectedVersion: "1", confirmDiscard: true };
    await expectJson(send("post", session + "/" + target).send(data), 409, { code, message });
  });
}

test("Referencias ausentes conservan respuesta privada y filtro de propietario", async t => {
  const query = t.mock.method(sequelize, "query", async () => []);
  const res = await expectJson(send("get", workout + "/references"), 404, missing);
  assert.equal(res.headers["cache-control"], "private, no-store");
  assert.deepEqual(query.mock.calls[0].arguments[1].bind, [workoutId, owner]);
});

test("Una confirmación de descarte falsa falla en el validador antes del dominio", async t => {
  const lookup = t.mock.method(WorkoutSession, "findOne", async () => null);
  await expectJson(send("post", session + "/discard").send({ expectedVersion: "1", confirmDiscard: false }), 400, {
    message: "Error de validación.",
    errors: [{ type: "field", value: false, msg: "Invalid value", path: "confirmDiscard", location: "body" }],
  });
  assert.equal(lookup.mock.callCount(), 0);
});

for (const [code, message] of [
  ["PLAN_NOT_ACTIVE", "El plan de entrenamiento no está activo."],
  ["ACTIVE_SESSION_EXISTS", "Ya existe una ejecución abierta."],
  ["DAY_MISMATCH", "El día o ciclo previsto ha cambiado."],
  ["INVALID_PLAN", "Prescripción incompleta."],
]) {
  test("Inicio de ejecución devuelve 409 " + code, async t => {
    const { parent, day } = execution(t);
    if (code === "PLAN_NOT_ACTIVE") parent.status = "paused";
    if (code === "DAY_MISMATCH") day.day_number = 2;
    t.mock.method(Workout, "findByPk", async () => day);
    t.mock.method(Workout, "findAll", async () => [day]);
    WorkoutSession.findOne.mock.mockImplementation(async ({ where }) =>
      code === "ACTIVE_SESSION_EXISTS" && where.status === "active" ? { id: sessionId } : null);
    await expectJson(send("post", workout + "/sessions").send({ session_uuid: uuid }), 409, { code, message });
  });
}

test("Un comentario vacío devuelve INVALID_NOTE sin reflejar el cuerpo", async () => {
  await expectJson(send("put", note).send({ comment: "  " }), 400,
    { code: "INVALID_NOTE", message: "Comentario no válido." });
});

test("El conflicto de versión de comentario conserva su mensaje específico", async t => {
  execution(t, { version: "2" });
  await expectJson(send("put", note).send({ comment: privateText }), 409, {
    code: "SESSION_VERSION_CONFLICT", message: "Actualiza la ejecución antes de continuar.",
  });
});

// Un error de lectura inesperado debe alcanzar el catch de la operación indicada.
const historyMessage = "Error al modificar el registro del historial.";
const sessionMessage = "Error al gestionar la ejecución deportiva.";
for (const [method, url, data, model, operation, message] of [
  ["post", "/api/plans", parameters, Exercise, "findAll", "Error al crear el plan de entrenamiento."],
  ["get", "/api/plans", null, TrainingPlan, "findAll", "Error al recuperar los planes de entrenamiento."],
  ["get", "/api/plans/active", null, TrainingPlan, "findOne", "Error al recuperar el plan activo."],
  ["get", plan, null, TrainingPlan, "findOne", "Error al recuperar el plan de entrenamiento."],
  ["get", plan + "/progress", null, TrainingPlan, "findOne", "Error al recuperar el progreso del plan."],
  ["patch", plan + "/status", { status: "paused" }, TrainingPlan, "findOne", "Error al actualizar el estado del plan."],
  ["delete", plan, null, TrainingPlan, "findOne", "Error al eliminar el plan de entrenamiento."],
  ["get", workout, null, Workout, "findByPk", "Error al recuperar el entrenamiento."],
  ["get", workout + "/progress", null, Workout, "findByPk", "Error al recuperar el progreso del entrenamiento."],
  ["get", exercise, null, WorkoutExercise, "findByPk", "Error al recuperar el ejercicio programado."],
  ["post", exercise + "/sets", set, WorkoutExercise, "findByPk", "Error al registrar la serie."],
  ["get", exercise + "/history", null, WorkoutExercise, "findByPk", "Error al recuperar el historial del ejercicio."],
  ["get", globalHistory, null, Exercise, "findByPk", "Error al recuperar el historial global del ejercicio."],
  ["patch", history + "?expectedVersion=1", { reps: 4 }, ExerciseHistory, "findOne", historyMessage],
  ["delete", history, null, ExerciseHistory, "findOne", historyMessage],
  ["get", session, null, WorkoutSession, "findOne", sessionMessage],
  ["get", workout + "/references", null, sequelize, "query", sessionMessage],
]) {
  test("500 seguro en " + method + " " + routeLabel(url), async t => {
    const failure = t.mock.method(model, operation, async () => {
      throw new DatabaseError(Object.assign(new Error(privateText), { sql: internal, code: "XX000" }));
    });
    const req = send(method, url);
    if (data) req.send(data);
    const res = await expectJson(req, 500, { message });
    assert.equal(failure.mock.callCount(), 1);
    if (operation === "query") assert.equal(res.headers["cache-control"], "private, no-store");
  });
}

test("Una restricción distinta al duplicado de serie conserva 500", async t => {
  execution(t);
  const failure = t.mock.method(ExerciseHistory, "create", async () => { throw unique("exercise_history_pkey"); });
  await expectJson(send("post", exercise + "/sets").send(set), 500, { message: "Error al registrar la serie." });
  assert.equal(failure.mock.callCount(), 1);
});

test("Un fallo al escribir el comentario devuelve 500 sin registrar la ruta ni el contenido", async t => {
  execution(t);
  t.mock.method(ExerciseSessionNote, "findOne", async () => null);
  const failure = t.mock.method(ExerciseSessionNote, "create", async () => {
    throw new DatabaseError(Object.assign(new Error(privateText), { sql: internal, code: "XX000" }));
  });
  await expectJson(send("put", note).send({ comment: privateText }), 500, { message: sessionMessage });
  assert.equal(failure.mock.callCount(), 1);
});
