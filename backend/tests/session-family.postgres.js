// Ensayo estructural independiente: no iniciar Express ni usar login con este esquema.
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readdir } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import { sequelize } from "../src/config/database.js";
import { verifyDisposable } from "./helpers/disposable.js";

await verifyDisposable(sequelize);
after(() => sequelize.close());
const db = sequelize.getQueryInterface();
const { User, UserSession, SessionFamily } = await import("../src/models/associations.js");
const file = "20261218230000-create-session-families.cjs";
const migration = (await import("../migrations/" + file)).default;
const rows = async (sql, bind = []) => (await sequelize.query(sql, { bind }))[0];
const files = (await readdir(new URL("../migrations/", import.meta.url)))
  .filter(name => name.endsWith(".cjs") && name <= file).sort();
assert.equal(files.length, 12);
assert.equal(files[11], file);

async function checkState(count) {
  const meta = await rows('SELECT name FROM "SequelizeMeta" ORDER BY name');
  assert.deepEqual(meta.map(row => row.name), files.slice(0, count));
  const columns = await db.describeTable("user_sessions");
  assert.equal((await db.showAllTables()).includes("session_families"), count === 12);
  for (const key of ["family_id", "revocation_reason"]) {
    assert.equal(Object.hasOwn(columns, key), count === 12);
  }
}

async function migrate(direction) {
  await verifyDisposable(sequelize);
  const down = direction === "down";
  if (down) await checkState(12);
  const count = down || direction === "baseline" ? 11 : 12;
  const target = down ? ["db:migrate:undo", "--name", file] : ["db:migrate", "--to", files[count - 1]];
  await promisify(execFile)(process.execPath, [
    "../node_modules/sequelize-cli/lib/sequelize", ...target, "--env", "test",
    "--config", "helpers/session-family-cli.cjs", "--migrations-path", "../migrations",
  ], { cwd: fileURLToPath(new URL(".", import.meta.url)), timeout: 60000 });
  await checkState(count);
}

function rejectSql(operation, code, name) {
  return assert.rejects(operation, error => {
    assert.equal(error.original?.code, code);
    assert.equal(code === "23502" ? error.original.column : error.original.constraint, name);
    return true;
  });
}

// Comparar definiciones reales, no solo nombres o recuentos.
async function schema() {
  return rows(`
    SELECT tablename AS relation, indexname AS name, indexdef AS definition
      FROM pg_indexes WHERE schemaname = 'public'
    UNION ALL SELECT conrelid::regclass::text, conname, pg_get_constraintdef(oid)
      FROM pg_constraint WHERE connamespace = 'public'::regnamespace
    UNION ALL SELECT table_name, column_name, data_type || is_nullable
      FROM information_schema.columns WHERE table_schema = 'public'
    ORDER BY 1,2,3`);
}

const owner = randomUUID();
const other = randomUUID();
// Texto de PostgreSQL: no perder microsegundos ni precisión decimal en JS.
const counts = { users: 2, exercises: 1, training_plans: 1, workouts: 1,
  workout_exercises: 1, workout_sessions: 2, exercise_history: 4, exercise_session_notes: 2 };
async function snapshot() {
  const [links] = await rows(`
    SELECT count(DISTINCT h.id)::int AS sets, count(DISTINCT n.id)::int AS notes
    FROM users u JOIN training_plans p ON p.user_id=u.id
    JOIN workouts w ON w.plan_id=p.id
    JOIN workout_exercises e ON e.workout_id=w.id
    JOIN exercises x ON x.id=e.exercise_id
    JOIN workout_sessions s ON (s.workout_id,s.plan_id,s.user_id)=(w.id,p.id,u.id)
    JOIN exercise_history h ON (h.workout_session_id,h.workout_id,h.workout_exercise_id)=(s.id,w.id,e.id)
    JOIN exercise_session_notes n ON (n.workout_session_id,n.workout_id,n.workout_exercise_id)=(s.id,w.id,e.id)`);
  assert.deepEqual(links, { sets: counts.exercise_history, notes: counts.exercise_session_notes });
  const result = {};
  for (const [table, count] of Object.entries(counts)) {
    result[table] = await rows(`SELECT to_jsonb(t)::text AS row FROM ${table} t ORDER BY id`);
    assert.equal(result[table].length, count, table);
  }
  return result;
}

async function seedSport() {
  await rows(`
    INSERT INTO exercises(name,instructions,category,tracking_type)
      VALUES ('Press','Empujar','strength','weight_reps');
    INSERT INTO workouts(plan_id,name,day_number,estimated_minutes)
      SELECT id,'Fuerza',1,60 FROM training_plans;
    INSERT INTO workout_exercises(workout_id,exercise_id,exercise_order,block_type,sets,reps)
      SELECT w.id,e.id,1,'main',2,8 FROM workouts w CROSS JOIN exercises e;
    INSERT INTO workout_sessions(user_id,plan_id,workout_id,session_uuid,cycle_number,
      started_at,finished_at,status,advance_reason)
      SELECT p.user_id,p.id,w.id,gen_random_uuid(),n,
        now() - (3-n)*interval '7 days',now() - (3-n)*interval '7 days' + interval '1 hour','finished','finish'
      FROM workouts w JOIN training_plans p ON p.id=w.plan_id CROSS JOIN generate_series(1,2) n;
    INSERT INTO exercise_history(workout_session_id,workout_id,workout_exercise_id,set_number,weight_kg,reps,rpe,performed_at)
      SELECT s.id,s.workout_id,e.id,n,40+s.cycle_number,8,7+n,s.started_at+n*interval '5 minutes'
      FROM workout_sessions s JOIN workout_exercises e USING(workout_id) CROSS JOIN generate_series(1,2) n;
    INSERT INTO exercise_session_notes(workout_session_id,workout_id,workout_exercise_id,comment)
      SELECT s.id,s.workout_id,e.id,'Serie de prueba ' || s.cycle_number
      FROM workout_sessions s JOIN workout_exercises e USING(workout_id);
  `);
}

test("Base nueva: UP, columnas, índices y DOWN sin residuos", async () => {
  assert.deepEqual(await db.showAllTables(), []);
  await migrate("baseline");
  const before = await schema();
  await migrate("up");
  assert.equal(await SessionFamily.count(), 0);
  const [reason] = await rows(`SELECT character_maximum_length AS length
    FROM information_schema.columns WHERE table_schema='public'
    AND table_name='user_sessions' AND column_name='revocation_reason'`);
  assert.equal(reason.length, 16);
  for (const model of [SessionFamily, UserSession]) {
    const columns = await db.describeTable(model.tableName);
    const laterColumn = model === SessionFamily ? "csrf_token_hash" : "csrf_bound";
    const attributes = Object.entries(model.rawAttributes).filter(([key]) => key !== laterColumn);
    assert.deepEqual(Object.keys(columns).sort(), attributes.map(([key]) => key).sort());
    for (const [key, attr] of attributes) {
      assert.equal(columns[key].allowNull, attr.allowNull, key);
    }
  }
  const definitions = new Map((await schema()).map(r => [r.name, r.definition]));
  assert.match(definitions.get("session_families_user_id_idx"), /\(user_id\)$/);
  assert.match(definitions.get("session_families_id_user_key"), /UNIQUE.*\(id, user_id\)/);
  assert.match(definitions.get("user_sessions_family_id_idx"), /\(family_id\)$/);
  assert.match(definitions.get("user_sessions_one_open_per_family"), /UNIQUE.*\(family_id\) WHERE \(revoked_at IS NULL\)/);
  await migrate("down");
  assert.deepEqual(await schema(), before);
});

test("M2 con histórico sintético: rollback, integridad, DOWN y segundo UP", async t => {
  await rows(`INSERT INTO users (id, username, email, password_hash)
    VALUES ($1,'TestUno','uno@example.test','synthetic'),($2,'TestDos','dos@example.test','synthetic')`, [owner, other]);
  await rows(`INSERT INTO training_plans (user_id,name,gender,goal,session_minutes,days_per_cycle)
    VALUES ($1,'Plan de prueba','male','strength',60,3)`, [owner]);
  await seedSport();
  const data = await snapshot();
  const before = await schema();
  await rows(`INSERT INTO user_sessions (user_id,token_hash,created_at,expires_at,revoked_at) VALUES
    ($1,'vigente','2020-01-01',now()+interval '1 day',NULL),
    ($1,'caducada','2020-01-01','2020-05-01',NULL),
    ($2,'revocada','2020-01-01','2020-05-01','2019-01-01')`, [owner, other]);

  await t.test("Cronología histórica inválida revierte DDL y backfill", async () => {
    const history = () => rows("SELECT to_jsonb(s)::text FROM user_sessions s ORDER BY id");
    const previous = await history();
    await verifyDisposable(sequelize);
    await rejectSql(migration.up(db), "23514", "session_families_chronology_check");
    await checkState(11);
    assert.deepEqual(await schema(), before);
    assert.deepEqual(await history(), previous);
    assert.deepEqual(await snapshot(), data);
  });

  await t.test("CLI: UP fallido conserva las once entradas, esquema y filas", async () => {
    const history = () => rows("SELECT to_jsonb(s)::text FROM user_sessions s ORDER BY id");
    const previous = await history();
    await assert.rejects(migrate("up"), error => {
      assert.equal(error.code, 1);
      assert.match(error.stderr, /session_families_chronology_check/);
      return true;
    });
    await checkState(11);
    assert.deepEqual(await schema(), before);
    assert.deepEqual(await history(), previous);
    assert.deepEqual(await snapshot(), data);
  });

  await rows("UPDATE user_sessions SET revoked_at='2020-02-01T00:00:00Z' WHERE token_hash='revocada'");
  const credentials = () => rows(`SELECT (to_jsonb(s) - ARRAY[
    'family_id','revocation_reason','revoked_at','updated_at'])::text AS stable
    FROM user_sessions s ORDER BY id`);
  const originals = await credentials();
  await migrate("up");
  const migrated = await schema();
  await t.test("Una familia terminal por generación; conserva revocación y datos", async () => {
    assert.equal(await SessionFamily.count(), 3);
    assert.deepEqual(await credentials(), originals);
    const history = await rows(`SELECT s.*, f.revoked_at AS terminal FROM user_sessions s
      JOIN session_families f ON (s.family_id,s.user_id)=(f.id,f.user_id)`);
    assert.equal(history.length, 3);
    assert.equal(new Set(history.map(s => s.family_id)).size, 3);
    for (const s of history) {
      assert.equal(s.revocation_reason, "historical");
      assert.ok(s.revoked_at);
      assert.deepEqual(s.terminal, s.revoked_at);
    }
    assert.equal(history.find(s => s.token_hash === "revocada").revoked_at.toISOString(), "2020-02-01T00:00:00.000Z");
    assert.deepEqual(await snapshot(), data);
  });

  // Este ensayo comprueba deliberadamente el esquema anterior al vínculo CSRF.
  const familyColumns = ["id", "user_id", "revoked_at", "created_at", "updated_at"];
  const generationColumns = ["id", "family_id", "user_id", "created_at", "revoked_at"];
  const createHistoricalFamily = () => SessionFamily.create({ user_id: owner }, {
    fields: familyColumns, returning: familyColumns,
  });
  const first = await createHistoricalFamily();
  const second = await createHistoricalFamily();
  // SQL directo para comprobar PostgreSQL sin que valide antes el ORM.
  // Creación y revocación en el mismo reloj de PostgreSQL, sin adelantar la baja.
  const insert = (family, user = owner, revoked = false, reason = null) => rows(`
    INSERT INTO user_sessions (family_id,user_id,token_hash,expires_at,created_at,revoked_at,revocation_reason)
    VALUES ($1,$2,$3,now()+interval '1 day',now(),CASE WHEN $4 THEN now() END,$5)`,
    [family, user, randomUUID(), revoked, reason]);

  await t.test("FK compuesta, familia obligatoria y propietario real", async () => {
    await rejectSql(insert(null), "23502", "family_id");
    for (const op of [() => insert(randomUUID()), () => insert(first.id, other)]) {
      await rejectSql(op(), "23503", "user_sessions_family_owner_fkey");
    }
  });

  await t.test("NULL y motivos: ambos presentes o ambos ausentes", async () => {
    for (const reason of ["rotated", "logout", "historical"]) {
      await insert(first.id, owner, true, reason);
      await rejectSql(insert(first.id, owner, false, reason), "23514", "user_sessions_revocation_pair_check");
    }
    await rejectSql(insert(first.id, owner, true), "23514", "user_sessions_revocation_pair_check");
    await rejectSql(insert(first.id, owner, true, "unknown"), "23514", "user_sessions_reason_check");
  });

  await t.test("Unicidad incluso caducada y familias independientes", async () => {
    await UserSession.create({ family_id: first.id, user_id: owner, token_hash: randomUUID(), expires_at: new Date(0) }, {
      fields: ["id", "family_id", "user_id", "token_hash", "expires_at"], returning: false,
    });
    await rejectSql(insert(first.id), "23505", "user_sessions_one_open_per_family");
    await insert(second.id);
  });

  await t.test("Asociaciones nuevas y directas conservadas", async () => {
    const user = await User.findByPk(owner);
    assert.equal((await user.getSessionFamilies({ attributes: familyColumns })).length, 4);
    assert.equal((await second.getUser()).id, owner);
    const [session] = await second.getGenerations({ attributes: generationColumns });
    assert.equal((await session.getFamily({ attributes: familyColumns })).id, second.id);
    assert.equal((await session.getUser()).id, owner);
    assert.ok((await user.getSessions({ attributes: generationColumns })).some(s => s.id === session.id));
  });

  await t.test("Cronología: rechaza inversión y admite igualdad", async () => {
    const day = n => new Date(Date.UTC(2020, 0, n));
    for (const [updated, revoked] of [[1, null], [3, 1], [3, 4]]) {
      await rejectSql(rows(`UPDATE session_families SET created_at='2020-01-02',
        updated_at=$1, revoked_at=$2 WHERE id=$3`,
        [day(updated), revoked === null ? null : day(revoked), second.id]),
        "23514", "session_families_chronology_check");
    }
    // Anomalía intencionada: la generación abierta es posterior al cierre familiar.
    await rows(`UPDATE session_families SET created_at=$1, updated_at=$1, revoked_at=$1
      WHERE id=$2`, [day(2), second.id]);
  });

  await t.test("Cascada del usuario sin plan, sin afectar al propietario del plan", async () => {
    const transaction = await sequelize.transaction();
    try {
      assert.equal(await User.destroy({ where: { id: other }, transaction }), 1);
      for (const model of [SessionFamily, UserSession]) {
        assert.equal(await model.count({ where: { user_id: other }, transaction }), 0);
        assert.equal(await model.count({ where: { user_id: owner }, transaction }), model === SessionFamily ? 4 : 7);
      }
    } finally {
      await transaction.rollback();
    }
  });

  await t.test("DOWN no rehabilita ni la generación abierta de una familia terminal; UP repetible", async () => {
    const [open] = await second.getGenerations({ attributes: generationColumns });
    assert.equal(open.revoked_at, null);
    const revoked = await rows("SELECT id,revoked_at FROM user_sessions WHERE revoked_at IS NOT NULL");
    const allCredentials = await credentials();
    const expectedDown = await rows(`
      SELECT s.id, COALESCE(s.revoked_at, CASE WHEN f.revoked_at IS NOT NULL
        THEN greatest(s.created_at,f.revoked_at) END)::text AS closed
      FROM user_sessions s JOIN session_families f ON f.id=s.family_id ORDER BY s.id`);
    await migrate("down");
    assert.deepEqual(await credentials(), allCredentials);
    assert.deepEqual(await rows("SELECT id,revoked_at::text AS closed FROM user_sessions ORDER BY id"), expectedDown);
    assert.deepEqual(await schema(), before);
    const restored = await rows("SELECT id,revoked_at FROM user_sessions");
    assert.equal(restored.length, revoked.length + 2);
    assert.ok(restored.find(r => r.id === open.id).revoked_at >= open.created_at);
    for (const row of revoked) assert.deepEqual(restored.find(r => r.id === row.id), row);
    assert.deepEqual(await snapshot(), data);
    await migrate("up");
    assert.deepEqual(await credentials(), allCredentials);
    const final = await rows(`
      SELECT s.id,s.revoked_at::text AS closed FROM user_sessions s
      JOIN session_families f ON (f.id,f.user_id)=(s.family_id,s.user_id)
      WHERE s.revocation_reason='historical' AND f.revoked_at=s.revoked_at
      AND f.created_at=s.created_at AND f.updated_at=s.updated_at ORDER BY s.id`);
    assert.equal(final.length, expectedDown.length);
    for (const [i, row] of expectedDown.entries()) {
      if (row.closed !== null) assert.deepEqual(final[i], row);
    }
    assert.deepEqual(await schema(), migrated);
    assert.deepEqual(await snapshot(), data);
    assert.equal(await SessionFamily.count(), restored.length);
    assert.equal(await UserSession.count({ where: { revoked_at: null } }), 0);
  });
});
