/** @typedef {import("../types/sport.types.ts").UUID} UUID */
/** @typedef {import("../types/sport.types.ts").ExerciseHistory} ExerciseHistory */
/** @typedef {import("../types/sport.types.ts").SessionProgress} SessionProgress */
/** @typedef {import("../types/sport.types.ts").PlanProgress} PlanProgress */
/** @typedef {import("../types/sport.types.ts").WorkoutProgress} WorkoutProgress */
/** @typedef {import("../types/sport.types.ts").CloseSessionInput} CloseSessionInput */
/** @typedef {import("../types/sport.types.ts").AdvanceReason} AdvanceReason */

import { phase } from "../training-engine/period.ts";
import { suggest } from "../training-engine/load.ts";
import { Op, Transaction, QueryTypes } from "sequelize";
import { sequelize } from "../config/database.js";
import { User, TrainingPlan, Workout, WorkoutExercise, WorkoutSession, ExerciseSessionNote, ExerciseHistory } from "../models/associations.js";
import { SportError } from "../errors/sport-error.ts";
import { cursor, progressOf, decideClosure } from "./workout-session.domain.ts";
import { planNotFound } from "./plan-errors.ts";

const snapshot = (fn) => sequelize.transaction({
  isolationLevel: Transaction.ISOLATION_LEVELS.REPEATABLE_READ,
  readOnly: true,
}, fn);

function requireResource(row) {
  if (!row) throw new SportError("NOT_FOUND", "Recurso deportivo no encontrado.");
  return row;
}

export function requireActive(plan) {
  if (plan.status !== "active")
    throw new SportError("PLAN_NOT_ACTIVE", "El plan de entrenamiento no está activo.");
}

/** @param {object} record @param {UUID} [sessionUuid] @returns {ExerciseHistory} */
export function publicSet(record, sessionUuid = record.execution.session_uuid) {
  const { workout_session_id, workout_id, execution, ...data } = record.toJSON();
  return { ...data, session_uuid: sessionUuid };
}

const ordered = [["exercise_order", "ASC"]];
const exercisesFor = (workout_id, transaction) =>
  WorkoutExercise.findAll({ where: { workout_id }, order: ordered, include: [{ association: "exercise", attributes: ["name"] }], transaction });

function targets(exercises, cycle) {
  return Object.fromEntries(exercises.filter(e => e.schedule).map(e => [e.id, e.schedule[cycle-1]]));
}

function summarize(execution, workout, plan, exercises, records, notes = execution.notes ?? []) {
  const prescription = targets(exercises, execution.cycle_number);
  const planned = exercises.map(e => ({ id:e.id, sets:prescription[e.id]?.sets ?? e.sets }));
  const order = new Map(exercises.map((e, i) => [e.id, i]));
  const dates = records.map(r => r.performed_at).sort((a, b) => a - b);
  const registeredSets = records.map(r => publicSet(r, execution.session_uuid))
    .sort((a, b) => order.get(a.workout_exercise_id) - order.get(b.workout_exercise_id)
      || a.set_number - b.set_number);
  return {
    workoutSessionId: execution.id, sessionUuid: execution.session_uuid,
    workoutId: workout.id, cycleNumber: execution.cycle_number, dayNumber: workout.day_number,
    status: execution.status, version: String(execution.version),
    canWrite: execution.status === "active" && plan.status === "active",
    startedAt: execution.started_at, finishedAt: execution.finished_at ?? null,
    discardedAt: execution.discarded_at ?? null,
    firstPerformedAt: dates[0] ?? null, lastPerformedAt: dates.at(-1) ?? null,
    isFinished: execution.status === "finished",
    advanced: execution.advance_reason === "finish", advanceReason: execution.advance_reason,
    notes: notes.map(n => ({
      workoutExerciseId: n.workout_exercise_id,
      exerciseName: exercises[order.get(n.workout_exercise_id)]?.exercise?.name,
      comment: n.comment,
    })),
    ...(plan.level ? { prescription } : {}), ...progressOf(planned, registeredSets), registeredSets,
  };
}

/** @returns {Promise<SessionProgress>} */
export async function summary(execution, workout, plan, transaction) {
  const exercises = await exercisesFor(workout.id, transaction);
  const records = await execution.getRecords({ transaction });
  return summarize(execution, workout, plan, exercises, records, await execution.getNotes({ transaction }));
}

// El cursor depende únicamente de decisiones confirmadas, incluso tras borrar series.
async function position(plan, transaction) {
  const last = await WorkoutSession.findOne({
    where: { plan_id: plan.id, advance_reason: "finish" },
    include: [{ association: "workout", required: true }],
    order: [["cycle_number", "DESC"], ["workout", "day_number", "DESC"]],
    transaction,
  });
  return {
    ...cursor(plan.days_per_cycle, last?.cycle_number, last?.workout.day_number),
    lastAdvancedAt: last?.finished_at ?? null,
  };
}

async function planState(plan, transaction) {
  const pos = await position(plan, transaction);
  const programComplete = Boolean(plan.level && pos.currentCycle > 12);
  const currentCycle = programComplete ? 12 : pos.currentCycle;
  const nextDay = programComplete ? null : pos.nextDay;
  const advancedDays = programComplete ? plan.days_per_cycle : pos.nextDay - 1;
  const lastAdvancedAt = pos.lastAdvancedAt;
  const daysPerCycle = plan.days_per_cycle;
  const workouts = await Workout.findAll({
    where: { plan_id: plan.id }, include: [{ association: "workoutExercises" }],
    transaction, order: [["day_number", "ASC"], ["workoutExercises", "exercise_order", "ASC"]],
  });
  const executions = await WorkoutSession.findAll({
    where: { plan_id: plan.id, cycle_number: currentCycle, status: { [Op.ne]: "discarded" } },
    include: [{ association: "records", separate: true }, { association: "notes", separate: true }], transaction,
    order: [["started_at", "DESC"], ["id", "DESC"]],
  });
  const days = workouts.map(w => {
    const row = executions.find(s => s.workout_id === w.id);
    const detail = row && summarize(row, w, plan, w.workoutExercises, row.records);
    return {
      id: w.id, name: w.name, dayNumber: w.day_number, totalExercises: w.workoutExercises.length,
      progress: detail?.progress ?? 0, isCompleted: detail?.isCompleted ?? false,
      advanced: detail?.advanced ?? false,
    };
  });
  const active = executions.find(s => s.status === "active");
  const activeWorkout = active && workouts.find(w => w.id === active.workout_id);
  // Última ejecución con todas las posiciones planificadas aún presentes.
  const [last] = await sequelize.query(`
    SELECT max(h.performed_at) AS completed FROM workout_sessions s
    JOIN exercise_history h ON h.workout_session_id = s.id
    WHERE s.plan_id = :plan AND s.user_id = :owner
      AND NOT EXISTS (
        SELECT 1 FROM workout_exercises e
        CROSS JOIN LATERAL generate_series(1,coalesce((e.schedule->(s.cycle_number-1)->>'sets')::integer,e.sets)) slot(n)
        WHERE e.workout_id = s.workout_id AND NOT EXISTS (
          SELECT 1 FROM exercise_history r WHERE r.workout_session_id = s.id
            AND r.workout_exercise_id = e.id AND r.set_number = slot.n
        )
      )`, { replacements: { plan: plan.id, owner: plan.user_id }, type: QueryTypes.SELECT, transaction });
  return {
    planId: plan.id, daysPerCycle, currentCycle, nextDay, days, lastAdvancedAt,
    ...(plan.level ? { programComplete, program: {
      ...phase(currentCycle,plan.level),
      recentEffort: Boolean(lastAdvancedAt && Date.now() - lastAdvancedAt.getTime() < 24*60*60*1000),
    } } : {}),
    completedDays: advancedDays, advancedDays, lastCompletedAt: last.completed,
    progress: Math.round(100 * advancedDays / daysPerCycle),
    nextWorkout: days.find(d => d.dayNumber === nextDay) ?? null,
    activeSession: active ? summarize(active, activeWorkout, plan, activeWorkout.workoutExercises, active.records) : null,
  };
}

/** @param {UUID} id @param {UUID} user_id @returns {Promise<PlanProgress>} */
export const getPlanProgress = (id, user_id) => snapshot(async transaction => {
  const plan = await TrainingPlan.findOne({ where: { id, user_id }, transaction });
  if (!plan) throw planNotFound();
  return planState(plan, transaction);
});

/** @param {UUID} id @param {UUID} user_id @returns {Promise<WorkoutProgress>} */
export const getWorkoutProgress = (id, user_id) => snapshot(async transaction => {
  const workout = await Workout.findByPk(id, {
    include: [{ association: "plan", where: { user_id } }], transaction,
  });
  if (!workout) throw new SportError("WORKOUT_NOT_FOUND", "Entrenamiento no encontrado.");
  const exercises = await exercisesFor(id, transaction);
  const rows = await WorkoutSession.findAll({
    where: { workout_id: id, user_id, status: { [Op.ne]: "discarded" } },
    include: [{ association: "records", separate: true }, { association: "notes", separate: true }], transaction,
    order: [["started_at", "DESC"], ["id", "DESC"]],
  });
  const sessions = rows.map(s => summarize(s, workout, workout.plan, exercises, s.records));
  let prescription, prescriptionCycle;
  if (workout.plan.level) {
    const { currentCycle } = await position(workout.plan, transaction);
    const week = Math.min(12,currentCycle);
    prescriptionCycle = week;
    prescription = targets(exercises,week);
    for (const e of exercises) {
      const history = sessions.map(s => ({ ...s, registeredSets:
        s.registeredSets.filter(r => r.workout_exercise_id === e.id) }));
      const suggestion = suggest(e.schedule,week,workout.plan.level,history);
      if (suggestion) prescription[e.id] = { ...prescription[e.id], suggestion };
    }
  }
  return {
    ...(prescription ? { prescription, prescriptionCycle } : {}),
    workoutId: workout.id, totalExercises: exercises.length, sessions,
    latestSession: sessions[0] ?? null, activeSession: sessions.find(s => s.status === "active") ?? null,
  };
});

/** @param {UUID} id @param {UUID} user_id @returns {Promise<SessionProgress>} */
export const readSession = (id, user_id) => snapshot(async transaction => {
  const row = requireResource(await WorkoutSession.findOne({
    where: { id, user_id }, include: ["workout", "plan"], transaction,
  }));
  return summary(row, row.workout, row.plan, transaction);
});

// La lectura inicial solo resuelve claves. Todas las escrituras toman el mismo orden.
async function lockParents(user_id, planId, workoutId, transaction) {
  const options = { transaction, lock: transaction.LOCK.UPDATE };
  requireResource(await User.findByPk(user_id, options));
  const plan = requireResource(await TrainingPlan.findOne({ where: { id: planId, user_id }, ...options }));
  const workout = requireResource(await Workout.findOne({ where: { id: workoutId, plan_id: plan.id }, ...options }));
  return { plan, workout, options };
}

async function assertDay(plan, workout, transaction, cycle) {
  const { nextDay, currentCycle } = await position(plan, transaction);
  if (nextDay !== workout.day_number || (cycle !== undefined && cycle !== currentCycle))
    throw new SportError("DAY_MISMATCH", "El día o ciclo previsto ha cambiado.");
  return currentCycle;
}

/** @param {UUID} id @param {UUID} user_id @param {UUID} session_uuid */
export const startSession = (id, user_id, session_uuid) => sequelize.transaction(async transaction => {
  const ref = requireResource(await Workout.findByPk(id, {
    include: [{ association: "plan", where: { user_id } }], transaction,
  }));
  const { plan, workout, options } = await lockParents(user_id, ref.plan_id, id, transaction);
  requireActive(plan);
  const prior = await WorkoutSession.findOne({ where: { user_id, session_uuid }, ...options });
  if (prior) {
    if (prior.workout_id !== workout.id || prior.status !== "active")
      throw new SportError("SESSION_UUID_CONFLICT", "Identificador ya utilizado.");
    return { created: false, session: await summary(prior, workout, plan, transaction) };
  }
  if (await WorkoutSession.findOne({ where: { plan_id: plan.id, status: "active" }, ...options }))
    throw new SportError("ACTIVE_SESSION_EXISTS", "Ya existe una ejecución abierta.");
  const cycle_number = await assertDay(plan, workout, transaction);
  const days = await Workout.findAll({ where: { plan_id: plan.id }, order: [["day_number", "ASC"]], transaction });
  const exercises = await exercisesFor(id, transaction);
  if (days.length !== plan.days_per_cycle || days.some((w, i) => w.day_number !== i + 1)
      || !exercises.length || exercises.some(e => !Number.isInteger(e.sets) || e.sets < 1))
    throw new SportError("INVALID_PLAN", "Prescripción incompleta.");
  const row = await WorkoutSession.create({
    user_id, session_uuid, workout_id: workout.id, plan_id: plan.id, cycle_number,
  }, { transaction });
  return { created: true, session: summarize(row, workout, plan, exercises, []) };
});

/** @param {UUID} id @param {UUID} user_id @param {"finished" | "discarded"} target @param {CloseSessionInput} input */
export const closeSession = (id, user_id, target, input) => sequelize.transaction(async transaction => {
  const where = { id, user_id };
  const ref = requireResource(await WorkoutSession.findOne({ where, transaction }));
  const { plan, workout, options } = await lockParents(user_id, ref.plan_id, ref.workout_id, transaction);
  const row = requireResource(await WorkoutSession.findOne({ where, ...options }));
  const exercises = await exercisesFor(workout.id, transaction);
  const records = await row.getRecords({ transaction });
  const notes = await row.getNotes({ transaction });
  let session = summarize(row, workout, plan, exercises, records, notes);
  const reason = decideClosure(session, target, input, notes.length > 0);
  if (reason !== null) {
    requireActive(plan);
    await assertDay(plan, workout, transaction, row.cycle_number);
    await row.update({
      status: target, advance_reason: reason, version: String(BigInt(row.version) + 1n),
      [target === "finished" ? "finished_at" : "discarded_at"]: new Date(),
    }, { transaction });
    if (plan.level && reason === "finish" && row.cycle_number === 12 &&
        workout.day_number === plan.days_per_cycle)
      await plan.update({ status:"completed" }, { transaction });
    session = summarize(row, workout, plan, exercises, records, notes);
  }
  return { session, planProgress: await planState(plan, transaction) };
});

/** @param {UUID} id @param {UUID} user_id @param {UUID} exerciseId @param {string | undefined} version @param {string | null} comment */
export const changeNote = (id, user_id, exerciseId, version, comment) => sequelize.transaction(async transaction => {
  const where = { id, user_id };
  const ref = requireResource(await WorkoutSession.findOne({ where, transaction }));
  const { plan, workout, options } = await lockParents(user_id, ref.plan_id, ref.workout_id, transaction);
  const row = requireResource(await WorkoutSession.findOne({ where, ...options }));
  requireActive(plan);
  if (row.status !== "active") throw new SportError("SESSION_CLOSED", "Ejecución cerrada.");
  if (String(row.version) !== version)
    throw new SportError("SESSION_VERSION_CONFLICT", "Actualiza la ejecución antes de continuar.");
  const exercise = requireResource(await WorkoutExercise.findOne({
    where: { id: exerciseId, workout_id: workout.id }, ...options,
  }));
  const keys = { workout_session_id: row.id, workout_id: workout.id, workout_exercise_id: exercise.id };
  const note = await ExerciseSessionNote.findOne({ where: keys, ...options });
  const changed = !note || note.comment !== comment;
  if (comment === null) await requireResource(note).destroy({ transaction });
  else if (!note) await ExerciseSessionNote.create({ ...keys, comment }, { transaction });
  else if (note.comment !== comment) await note.update({ comment }, { transaction });
  if (changed)
    await row.update({ version: String(BigInt(row.version) + 1n) }, { transaction });
  return { created: !note, session: comment === null ? null : await summary(row, workout, plan, transaction) };
});

// Una instantánea SQL. Series y comentario pueden proceder de cierres distintos.
/** @param {UUID} id @param {UUID} owner */
export async function workoutReferences(id, owner) {
  const [result] = await sequelize.query(`
    WITH target AS (
      SELECT w.id FROM workouts w JOIN training_plans p ON p.id = w.plan_id
      WHERE w.id = $1 AND p.user_id = $2
    ), requested AS (
      SELECT DISTINCT e.exercise_id FROM workout_exercises e JOIN target t ON t.id = e.workout_id
    ), eligible AS (
      SELECT e.exercise_id, e.id AS programmed,
             coalesce((e.schedule->(s.cycle_number-1)->>'sets')::integer,e.sets) AS sets, e.exercise_order,
             s.id AS execution, s.finished_at
      FROM requested r
      JOIN workout_exercises e ON e.exercise_id = r.exercise_id
      JOIN workout_sessions s ON s.workout_id = e.workout_id
      WHERE s.user_id = $2 AND s.status = 'finished'
    ), latest AS (
      SELECT DISTINCT ON (e.exercise_id) e.exercise_id, e.execution, e.finished_at
      FROM eligible e
      WHERE EXISTS (SELECT 1 FROM exercise_history h
        WHERE h.workout_session_id = e.execution AND h.workout_exercise_id = e.programmed)
      ORDER BY e.exercise_id, e.finished_at DESC, e.execution DESC
    ), previous_sets AS (
      SELECT e.exercise_id, l.finished_at, jsonb_agg(jsonb_build_object(
        'set_number', h.set_number, 'additional', h.set_number > e.sets,
        'weight_kg', h.weight_kg, 'reps', h.reps, 'duration_seconds', h.duration_seconds,
        'distance_meters', h.distance_meters, 'rpe', h.rpe
      ) ORDER BY e.exercise_order, h.set_number) AS records
      FROM latest l JOIN eligible e USING (exercise_id, execution)
      JOIN exercise_history h ON h.workout_session_id = e.execution AND h.workout_exercise_id = e.programmed
      GROUP BY e.exercise_id, l.finished_at
    ), previous_notes AS (
      SELECT DISTINCT ON (e.exercise_id) e.exercise_id, e.finished_at, n.comment
      FROM eligible e JOIN exercise_session_notes n
        ON n.workout_session_id = e.execution AND n.workout_exercise_id = e.programmed
      ORDER BY e.exercise_id, e.finished_at DESC, e.execution DESC, n.updated_at DESC, n.id DESC
    )
    SELECT (SELECT coalesce(jsonb_object_agg(r.exercise_id, jsonb_build_object(
      'setsFinishedAt', h.finished_at, 'sets', coalesce(h.records, '[]'::jsonb),
      'commentFinishedAt', n.finished_at, 'comment', n.comment
    )), '{}'::jsonb)
      FROM requested r LEFT JOIN previous_sets h USING (exercise_id)
      LEFT JOIN previous_notes n USING (exercise_id)
      WHERE h.exercise_id IS NOT NULL OR n.exercise_id IS NOT NULL
    ) AS refs FROM target
  `, { bind: [id, owner], type: QueryTypes.SELECT });
  return requireResource(result).refs;
}
