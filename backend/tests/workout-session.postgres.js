// Solo ensayo explícito en una base desechable nueva. Fuera de npm test.
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readdir } from "node:fs/promises";
import { Sequelize } from "sequelize";
import { verifyDisposable } from "./helpers/disposable.js";
import { sequelize } from "../src/config/database.js";

await verifyDisposable(sequelize);
const { withTestUsers, loginUser, createTestPlan, authenticatedRequest, getTestWorkout,
  WorkoutSession, WorkoutExercise, ExerciseHistory, Exercise } = await import("./helpers/sports.helpers.js");
const notesMigration = (await import("../migrations/20261214180000-create-exercise-session-notes.cjs")).default;
const migration = (await import("../migrations/20261214120000-create-workout-sessions.cjs")).default;

test("Esquema vacío, migraciones versionadas, reversión y catálogo de ensayo", async () => {
  const db = sequelize.getQueryInterface();
  assert.deepEqual(await db.showAllTables(), []);
  const files = await readdir(new URL("../migrations/", import.meta.url));
  for (const file of files.filter(f => f.endsWith(".cjs")).sort()) {
    const script = (await import("../migrations/" + file)).default;
    await script.up(db, Sequelize);
  }
  assert.ok((await db.describeTable("exercise_history")).workout_session_id);
  await notesMigration.down(db);
  await migration.down(db);
  assert.ok((await db.describeTable("exercise_history")).session_uuid);
  await migration.up(db);
  await notesMigration.up(db);
  const columns = await db.describeTable("exercise_history");
  assert.equal(columns.session_uuid, undefined);
  assert.equal(columns.workout_session_id.allowNull, false);
  const seed = await import("../seeders/20261203161434-import-exercise-catalog.cjs");
  await seed.default.up(db);
});

test("Propiedad, FK compuestas, cierre concurrente, reversión y avance histórico", async t => {
  await withTestUsers(["user", "admin"], async ([user, other]) => {
    const client = await loginUser(user);
    const admin = await loginUser(other);
    const plan = await createTestPlan(client);
    const { workout } = await getTestWorkout(plan.id);
    const foreign = await getTestWorkout((await createTestPlan(admin)).id);
    const exercises = await WorkoutExercise.findAll({ where: { workout_id: workout.id },
      include: [{ model: Exercise, as: "exercise", where: { tracking_type: "weight_reps" } }] });
    const exercise = exercises.find(e => e.sets >= 2);
    assert.ok(exercise);
    const post = (url, data) => authenticatedRequest(client, "post", "/api/" + url).send(data);
    const start = () => post("workouts/" + workout.id + "/sessions", { session_uuid: randomUUID() });
    const starts = await Promise.all([start(), start()]);
    assert.deepEqual(starts.map(r => r.status).sort(), [201, 409]);
    const initial = starts.find(r => r.status === 201).body;
    const url = "workout-sessions/" + initial.workoutSessionId;
    const read = () => authenticatedRequest(client, "get", "/api/" + url).expect(200);
    assert.equal((await read()).body.registeredSetCount, 0);
    await authenticatedRequest(admin, "get", "/api/" + url).expect(404);
    await authenticatedRequest(admin, "post", "/api/" + url + "/discard")
      .send({ expectedVersion: "1", confirmDiscard: true }).expect(404);
    const fk = constraint => error => error.parent?.code === "23503" && error.parent.constraint === constraint;
    await assert.rejects(ExerciseHistory.create({
      workout_session_id: initial.workoutSessionId, workout_id: workout.id,
      workout_exercise_id: foreign.workoutExercise.id, set_number: 1, reps: 1, rpe: 5,
    }), fk("eh_programmed_workout_fk"));
    await assert.rejects(migration.down(sequelize.getQueryInterface()), /tablas deportivas vacías/);
    const discard = () => post(url + "/discard", { expectedVersion: "1", confirmDiscard: true });
    await discard().expect(200);
    await discard().expect(200);
    assert.equal((await read()).body.version, "2");
    await assert.rejects(WorkoutSession.create({
      user_id: other.id, plan_id: plan.id, workout_id: workout.id, cycle_number: 1, session_uuid: randomUUID(),
    }), fk("ws_plan_owner_fk"));
    const opened = (await start().expect(201)).body;
    const current = "workout-sessions/" + opened.workoutSessionId;
    const save = n => post("workout-exercises/" + exercise.id + "/sets", {
      session_uuid: opened.sessionUuid, set_number: n, reps: 8, weight_kg: 15, rpe: 7,
    });
    const first = (await save(1).expect(201)).body;
    const finish = expectedVersion => post(current + "/finish", { expectedVersion, confirmPartial: true });
    const findAll = WorkoutSession.findAll;
    const hook = t.mock.method(WorkoutSession, "findAll", async function (options) {
      if (options.include?.some(item => item.association === "records")) throw new Error("fallo simulado");
      return findAll.call(this, options);
    });
    try {
      await finish("2").expect(500);
    } finally {
      hook.mock.restore();
    }
    const original = await WorkoutSession.findByPk(opened.workoutSessionId);
    assert.equal(original.status, "active");
    assert.equal(original.version, "2");
    const [set, end] = await Promise.all([save(2), finish("2")]);
    assert.deepEqual([set.status, end.status].sort(), set.status === 201 ? [201, 409] : [200, 409]);
    if (set.status === 201) assert.equal(end.body.code, "SESSION_VERSION_CONFLICT");
    else assert.equal(set.body.code, "SESSION_CLOSED");
    const version = set.status === 201 ? "3" : "2";
    const results = await Promise.all([finish(version), finish(version)]);
    for (const result of results) {
      assert.equal(result.status, 200);
      assert.equal(result.body.planProgress.nextDay, 2);
      assert.equal(result.body.session.isCompleted, false);
    }
    assert.deepEqual(results[0].body, results[1].body);
    await authenticatedRequest(client, "delete", "/api/exercise-history/" + first.exerciseHistory.id).expect(204);
    const state = await authenticatedRequest(client, "get", "/api/plans/" + plan.id + "/progress").expect(200);
    assert.equal(state.body.nextDay, 2);
  });
});

test("Sin inicio no hay alta. Una ejecución pausada se recupera y el 100 % espera confirmación", async () => {
  await withTestUsers(["user"], async ([user]) => {
    const client = await loginUser(user);
    const plan = await createTestPlan(client);
    const { workout } = await getTestWorkout(plan.id);
    const api = (method, path) => authenticatedRequest(client, method, "/api/" + path);
    const exercises = await WorkoutExercise.findAll({
      where: { workout_id: workout.id }, include: ["exercise"],
    });
    const session_uuid = randomUUID();
    const save = (exercise, set_number) => {
      const fields = { weight: ["weight_kg", 20], reps: ["reps", 8],
        time: ["duration_seconds", 30], distance: ["distance_meters", 100] };
      const metrics = exercise.exercise.tracking_type.split("_").map(key => fields[key]);
      return api("post", "workout-exercises/" + exercise.id + "/sets")
        .send({ session_uuid, set_number, rpe: 6, ...Object.fromEntries(metrics) });
    };
    await save(exercises[0], 1).expect(404);
    const begin = () => api("post", "workouts/" + workout.id + "/sessions").send({ session_uuid });
    const open = (await begin().expect(201)).body;
    assert.equal((await begin().expect(200)).body.workoutSessionId, open.workoutSessionId);
    const progress = async () => (await api("get", "workouts/" + workout.id + "/progress").expect(200)).body;
    const change = status => api("patch", "plans/" + plan.id + "/status").send({ status });
    await change("completed").expect(409);
    await change("paused").expect(200);
    assert.equal((await progress()).activeSession.canWrite, false);
    await save(exercises[0], 1).expect(409);
    await change("active").expect(200);
    for (const exercise of exercises) {
      for (let n = 1; n <= exercise.sets; n++) await save(exercise, n).expect(201);
    }
    const { activeSession } = await progress();
    assert.equal(activeSession.progress, 100);
    assert.equal(activeSession.isFinished, false);
    const finish = await api("post", "workout-sessions/" + open.workoutSessionId + "/finish")
      .send({ expectedVersion: activeSession.version, confirmPartial: false }).expect(200);
    assert.equal(finish.body.session.isFinished, true);
    assert.equal(finish.body.planProgress.nextDay, 2);
    assert.equal((await progress()).activeSession, null);
  });
});

test("Adicionales: límite, competencia, huecos, pausa y cierre con progreso real", async () => {
  await withTestUsers(["user"], async ([user]) => {
    const client = await loginUser(user);
    const plan = await createTestPlan(client);
    const { workout } = await getTestWorkout(plan.id);
    const exercise = await WorkoutExercise.findOne({ where: { workout_id: workout.id },
      include: [{ association: "exercise", where: { tracking_type: "weight_reps" } }] });
    const n = exercise.sets;
    const api = (method, path) => authenticatedRequest(client, method, "/api/" + path);
    const session_uuid = randomUUID();
    const start = await api("post", "workouts/" + workout.id + "/sessions").send({ session_uuid }).expect(201);
    const path = "workout-sessions/" + start.body.workoutSessionId;
    const save = (set_number, rpe = 7) => api("post", "workout-exercises/" + exercise.id + "/sets")
      .send({ session_uuid, set_number, rpe, weight_kg: 40, reps: 8 });
    const reject = async (position, code, status = 409) =>
      assert.equal((await save(position).expect(status)).body.code, code);
    await reject(n + 1, "PLANNED_SETS_INCOMPLETE");
    if (n > 1) await reject(2, "PLANNED_SETS_INCOMPLETE");
    const rows = [];
    for (let i = 1; i <= n; i++) rows.push((await save(i).expect(201)).body.exerciseHistory);
    const read = async () => (await api("get", path).expect(200)).body;
    const before = await read();
    await save(n + 1, null).expect(400);
    await reject(n + 2, "INVALID_EXTRA_SET_NUMBER");
    const concurrent = await Promise.all([save(n + 1), save(n + 1)]);
    assert.deepEqual(concurrent.map(r => r.status).sort(), [201, 409]);
    assert.equal(concurrent.find(r => r.status === 409).body.code, "SET_ALREADY_EXISTS");
    rows.push(concurrent.find(r => r.status === 201).body.exerciseHistory);
    const change = status => api("patch", "plans/" + plan.id + "/status").send({ status }).expect(200);
    await change("paused");
    await reject(n + 2, "PLAN_NOT_ACTIVE");
    await change("active");
    for (let i = 2; i <= 10; i++) rows.push((await save(n + i).expect(201)).body.exerciseHistory);
    await reject(n + 11, "EXTRA_SET_LIMIT_REACHED", 400);
    const full = await read();
    assert.equal(full.registeredSetCount, n + 10);
    assert.equal(full.progress, before.progress);
    assert.equal(BigInt(full.version), BigInt(before.version) + 10n);
    // Usamos la ruta de borrado existente para preparar huecos en la prueba.
    for (const index of [0, n, n + 2])
      await api("delete", "exercise-history/" + rows[index].id).expect(204);
    await reject(n + 1, "PLANNED_SETS_INCOMPLETE");
    await save(1).expect(201);
    await reject(n + 3, "INVALID_EXTRA_SET_NUMBER");
    await save(n + 1).expect(201);
    const restored = (await save(n + 3).expect(201)).body.session;
    assert.equal(restored.progress, before.progress);
    assert.deepEqual(restored.registeredSets.map(r => r.set_number),
      Array.from({ length: n + 10 }, (_, i) => i + 1));
    const closed = await api("post", path + "/finish")
      .send({ expectedVersion: restored.version, confirmPartial: true }).expect(200);
    assert.equal(closed.body.planProgress.nextDay, 2);
    assert.equal(closed.body.session.progress, before.progress);
    await reject(n + 1, "SESSION_CLOSED");
  });
});

test("Corrección de series propias, conflictos, huecos y avance terminal", async () => {
  await withTestUsers(["user", "admin"], async ([user, other]) => {
    const client = await loginUser(user);
    const admin = await loginUser(other);
    const plan = await createTestPlan(client);
    const { workout } = await getTestWorkout(plan.id);
    const exercise = await WorkoutExercise.findOne({ where: { workout_id: workout.id },
      include: [{ association: "exercise", where: { tracking_type: "weight_reps" } }] });
    const api = (method, path, auth = client) => authenticatedRequest(auth, method, "/api/" + path);
    const session_uuid = randomUUID();
    const start = await api("post", "workouts/" + workout.id + "/sessions").send({ session_uuid }).expect(201);
    const path = "workout-sessions/" + start.body.workoutSessionId;
    const read = async () => (await api("get", path).expect(200)).body;
    const save = n => api("post", "workout-exercises/" + exercise.id + "/sets")
      .send({ session_uuid, set_number: n, reps: 8, weight_kg: 50, rpe: 7 }).expect(201);
    const ids = [];
    for (let n = 1; n <= exercise.sets + 1; n++) ids.push((await save(n)).body.exerciseHistory.id);
    const first = "exercise-history/" + ids[0];
    const extra = "exercise-history/" + ids.at(-1);
    const initial = await read();
    const v = initial.version;
    const act = (method, url, version, auth) => api(method, url, auth).query({ expectedVersion: version });
    const patch = (url, version, body) => act("patch", url, version).send(body);
    await api("patch", first).send({ reps: 9 }).expect(400);
    for (const body of [{}, { reps: -1 }, { reps: 1.5 }, { weight_kg: 1.001 }, { rpe: 0 },
      { rpe: 11 }, { rpe: null }, { rpe: "7" }, { duration_seconds: 30 }, { distance_meters: 1 },
      { id: ids[1] }, { session_uuid }, { workout_exercise_id: exercise.id }, { user_id: user.id },
      { workout_session_id: start.body.workoutSessionId }, { set_number: 2 }])
      await patch(first, v, body).expect(400);
    for (const method of ["patch", "delete"]) {
      await act(method, first, v, admin).send({ reps: 9 }).expect(404);
      await act(method, first, v).unset("x-csrf-token").expect(403);
      await act(method, first, v).set("x-expected-user-id", other.id).expect(409);
      await act(method, first, "0").expect(400);
    }
    const change = status => api("patch", "plans/" + plan.id + "/status").send({ status }).expect(200);
    await change("paused");
    await patch(first, v, { reps: 9 }).expect(409);
    await act("delete", extra, v).expect(409);
    await change("active");
    assert.equal((await read()).version, v);
    const edit = (await patch(first, v, { reps: 9, weight_kg: 55.25 }).expect(200)).body;
    assert.equal(edit.exerciseHistory.reps, 9);
    assert.equal(Number(edit.exerciseHistory.rpe), 7);
    assert.equal(Number(edit.exerciseHistory.weight_kg), 55.25);
    assert.equal(edit.session.progress, initial.progress);
    await act("delete", first, v).expect(409);
    const same = await patch(first, edit.session.version, { reps: 9 }).expect(200);
    assert.equal(same.body.session.version, edit.session.version);
    const edited = (await patch(extra, edit.session.version, { rpe: 8.5 }).expect(200)).body;
    assert.equal(Number(edited.exerciseHistory.rpe), 8.5);
    const race = await Promise.all([patch(first, edited.session.version, { reps: 10 }),
      act("delete", extra, edited.session.version)]);
    assert.deepEqual(race.map(r => r.status), race[0].status === 200 ? [200, 409] : [409, 204]);
    assert.equal(race.find(r => r.status === 409).body.code, "SESSION_VERSION_CONFLICT");
    let state = await read();
    assert.equal(BigInt(state.version), BigInt(edited.session.version) + 1n);
    if (race[1].status !== 204) await act("delete", extra, state.version).expect(204);
    assert.equal((await read()).progress, initial.progress);
    await save(exercise.sets + 1);
    state = await read();
    await act("delete", first, state.version).expect(204);
    const gap = await read();
    assert.ok(gap.progress < initial.progress);
    assert.ok(gap.registeredSets.some(r => r.set_number === exercise.sets + 1));
    const fixed = (await save(1)).body;
    assert.equal(fixed.session.progress, initial.progress);
    const end = (await api("post", path + "/finish")
      .send({ expectedVersion: fixed.session.version, confirmPartial: true }).expect(200)).body;
    const saved = "exercise-history/" + fixed.exerciseHistory.id;
    const closed = await patch(saved, end.session.version, { reps: 11 }).expect(409);
    assert.equal(closed.body.code, "SESSION_CLOSED");
    await act("delete", saved, end.session.version).expect(204);
    assert.equal((await read()).advanced, true);
    assert.equal((await api("get", "plans/" + plan.id + "/progress")).body.nextDay, 2);
  });
});

test("Comentarios privados, versión, aislamiento, restricciones y cierre sin avance", async () => {
  await withTestUsers(["user", "admin"], async ([user, other]) => {
    const client = await loginUser(user);
    const admin = await loginUser(other);
    const plan = await createTestPlan(client);
    const { workout } = await getTestWorkout(plan.id);
    const exercise = await WorkoutExercise.findOne({ where: { workout_id: workout.id } });
    const foreign = await WorkoutExercise.findOne({ where: { workout_id: { [Sequelize.Op.ne]: workout.id } } });
    const api = (method, path) => authenticatedRequest(client, method, "/api/" + path);
    const { body: start } = await api("post", "workouts/" + workout.id + "/sessions")
      .send({ session_uuid: randomUUID() }).expect(201);
    const path = "workout-sessions/" + start.workoutSessionId;
    const url = path + "/exercises/" + exercise.id + "/note";
    const note = version => url + "?expectedVersion=" + version;
    const put = (v, comment) => api("put", note(v)).send({ comment });
    const read = async () => (await api("get", path).expect(200)).body;
    for (const method of ["put", "delete"]) {
      await api(method, note(1)).unset("x-csrf-token").send({ comment: "x" }).expect(403);
      await authenticatedRequest(admin, method, "/api/" + note(1))
        .send(method === "put" ? { comment: "x" } : {}).expect(404);
    }
    const malformed = await api("put", note(1)).type("json").send('{"comment":"privado"').expect(400);
    assert.equal(malformed.body.code, "INVALID_NOTE");
    assert.ok(!malformed.text.includes("privado"));
    await api("put", url).send({ comment: "x" }).expect(400);
    await api("put", note(1).replace(exercise.id, foreign.id)).send({ comment: "x" }).expect(404);
    for (const comment of ["", " \t\n\u00a0", null, 1, "x".repeat(1001), "x\0"])
      await put(1, comment).expect(400);
    const invalid = await api("put", note(1)).send({ comment: "privado", user_id: user.id }).expect(400);
    assert.ok(!invalid.text.includes("privado"));
    const raced = await Promise.all([put(1, "a"), put(1, "b")]);
    assert.deepEqual(raced.map(r => r.status).sort(), [201, 409]);
    const text = "😀".repeat(998) + "\nx";
    const result = await put(2, text.replace("\n", "\r\n")).expect(200);
    assert.equal(result.body.progress, 0);
    assert.equal(result.body.notes[0].comment, text);
    assert.ok(result.body.notes[0].exerciseName);
    assert.equal((await put(3, text).expect(200)).body.version, "3");
    await assert.rejects(notesMigration.down(sequelize.getQueryInterface()), /Reversión cancelada/);
    const insert = (eid, comment, wid = workout.id) => sequelize.query(
      "INSERT INTO exercise_session_notes(workout_session_id,workout_id,workout_exercise_id,comment) VALUES ($1,$2,$3,$4)",
      { bind: [start.workoutSessionId, wid, eid, comment] });
    for (const [run, constraint] of [
      [() => insert(exercise.id, "x"), "esn_session_exercise_uq"],
      [() => insert(foreign.id, "x"), "esn_programmed_workout_fk"],
      [() => insert(foreign.id, "x", foreign.workout_id), "esn_session_workout_fk"],
      [() => insert(exercise.id, " \n\t"), "esn_comment_ck"],
    ]) await assert.rejects(run(), err => err.original.constraint === constraint);
    await api("delete", note(2)).expect(409);
    await api("patch", "plans/" + plan.id + "/status").send({ status: "paused" }).expect(200);
    await put(3, "x").expect(409);
    await api("delete", note(3)).expect(409);
    await api("patch", "plans/" + plan.id + "/status").send({ status: "active" }).expect(200);
    await api("delete", note(3)).expect(204);
    assert.deepEqual((await read()).notes, []);
    await put(4, "conservar").expect(201);
    await api("post", path + "/discard").send({ expectedVersion: "5", confirmDiscard: true }).expect(409);
    const closed = await api("post", path + "/finish").send({ expectedVersion: "5", confirmPartial: true }).expect(200);
    assert.equal(closed.body.planProgress.nextDay, 1);
    assert.equal(closed.body.session.advanced, false);
    assert.equal((await read()).notes[0].comment, "conservar");
    await put(6, "x").expect(409);
    await api("delete", note(6)).expect(409);
    const next = await api("post", "workouts/" + workout.id + "/sessions").send({ session_uuid: randomUUID() }).expect(201);
    assert.deepEqual(next.body.notes, []);
    const progress = await api("get", "workouts/" + workout.id + "/progress").expect(200);
    assert.equal(progress.body.sessions.find(s => s.isFinished).notes[0].comment, "conservar");
    const planned = await WorkoutExercise.findOne({ where: { workout_id: workout.id },
      include: [{ association: "exercise", where: { tracking_type: "weight_reps" } }] });
    const target = "workout-sessions/" + next.body.workoutSessionId;
    await api("put", target + "/exercises/" + planned.id + "/note?expectedVersion=1")
      .send({ comment: "independiente" }).expect(201);
    const set = await api("post", "workout-exercises/" + planned.id + "/sets")
      .send({ session_uuid: next.body.sessionUuid, set_number: 1, reps: 8, weight_kg: 50, rpe: 7 }).expect(201);
    assert.equal(set.body.session.notes[0].comment, "independiente");
    await api("delete", "exercise-history/" + set.body.exerciseHistory.id + "?expectedVersion=3").expect(204);
    assert.equal((await api("get", target).expect(200)).body.notes[0].comment, "independiente");
    await api("delete", "plans/" + plan.id).expect(204);
    await api("get", target).expect(404);
    const [remaining] = await sequelize.query("SELECT 1 FROM exercise_session_notes WHERE workout_id = $1",
      { bind: [workout.id] });
    assert.equal(remaining.length, 0);
  });
});

test("Referencias por catálogo entre planes, fechas independientes y aislamiento", async () => {
  const { getSharedTestExercise } = await import("./helpers/sports.helpers.js");
  await withTestUsers(["user", "admin"], async ([user, other]) => {
    const client = await loginUser(user);
    const admin = await loginUser(other);
    const api = (method, path, who = client) => authenticatedRequest(who, method, "/api/" + path);
    const first = await createTestPlan(client);
    const foreign = await createTestPlan(admin);
    const { exerciseA: e, exerciseB: b } = await getSharedTestExercise(first.id, foreign.id);
    const refs = (ex, who) => api("get", "workouts/" + ex.workout_id + "/references", who);
    const read = async ex => (await refs(ex).expect(200)).body[e.exercise_id];
    const start = async (ex, who) => (await api("post", "workouts/" + ex.workout_id + "/sessions", who)
      .send({ session_uuid: randomUUID() }).expect(201)).body;
    const close = async (s, who) => (await api("post", "workout-sessions/" + s.workoutSessionId + "/finish", who)
      .send({ expectedVersion: s.version, confirmPartial: true }).expect(200)).body.session;
    const note = async (ex, s, comment, who) => (await api("put", "workout-sessions/" + s.workoutSessionId
      + "/exercises/" + ex.id + "/note?expectedVersion=" + s.version, who).send({ comment }).expect(201)).body;
    const set = async (ex, s, n, kg, who) => (await api("post", "workout-exercises/" + ex.id + "/sets", who)
      .send({ session_uuid: s.sessionUuid, set_number: n, reps: 8, weight_kg: kg, rpe: 7.5 }).expect(201)).body.session;

    await refs(e, admin).expect(404);
    await refs({ workout_id: "invalid" }).expect(400);
    await refs(e).set("x-expected-user-id", other.id).expect(409);
    assert.deepEqual((await refs(e).expect(200)).body, {});
    const discarded = await start(e);
    await api("post", "workout-sessions/" + discarded.workoutSessionId + "/discard")
      .send({ expectedVersion: discarded.version, confirmDiscard: true }).expect(200);
    const old = await close(await note(e, await start(e), "anterior"));
    assert.deepEqual((await read(e)).sets, []);
    assert.equal((await read(e)).comment, "anterior");
    const newer = await close(await note(e, await start(e), "técnica"));
    assert.notEqual(newer.finishedAt, old.finishedAt);
    let session = await start(e);
    for (let n = 1; n <= e.sets + 1; n++) session = await set(e, session, n, 32.5);
    assert.deepEqual((await read(e)).sets, []);
    const done = await close(session);
    await api("patch", "plans/" + first.id + "/status").send({ status: "paused" }).expect(200);
    const current = await createTestPlan(client);
    const ex = await WorkoutExercise.findOne({ where: { exercise_id: e.exercise_id },
      include: [{ association: "workout", where: { plan_id: current.id, day_number: 1 } }] });
    assert.ok(ex);
    const active = await set(ex, await note(ex, await start(ex), "actual"), 1, 44);
    await close(await set(b, await note(b, await start(b, admin), "ajena", admin), 1, 80, admin), admin);
    const r = await read(ex);
    assert.equal(r.comment, "técnica");
    assert.equal(Date.parse(r.commentFinishedAt), Date.parse(newer.finishedAt));
    assert.equal(Date.parse(r.setsFinishedAt), Date.parse(done.finishedAt));
    assert.equal(r.sets.length, e.sets + 1);
    assert.equal(r.sets[0].additional, false);
    assert.equal(r.sets.at(-1).additional, true);
    assert.equal(r.sets.at(-1).set_number, e.sets + 1);
    assert.ok(r.sets.every(row => row.weight_kg === 32.5 && row.rpe === 7.5 && row.reps === 8));
    await close(active);
    const latest = await read(ex);
    assert.equal(latest.sets.length, 1);
    assert.equal(latest.sets[0].weight_kg, 44);
    assert.equal(latest.comment, "actual");
  });
});
