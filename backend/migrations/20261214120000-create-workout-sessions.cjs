"use strict";

// El corte de datos de prueba se autoriza y ejecuta por separado.
function migrate({ sequelize }, sql, reverting = false) {
  return sequelize.transaction(async (transaction) => {
    const tables = ["training_plans", "workouts", "workout_exercises", "exercise_history"];
    if (reverting) tables.push("workout_sessions");
    await sequelize.query(`LOCK TABLE ${tables.join(", ")} IN ACCESS EXCLUSIVE MODE`, { transaction });
    for (const table of tables) {
      const [rows] = await sequelize.query(`SELECT 1 FROM ${table} LIMIT 1`, { transaction });
      if (rows.length) throw new Error(`TF-023 requiere tablas deportivas vacías. Hay registros en ${table}.`);
    }
    await sequelize.query(sql, { transaction });
  });
}

module.exports = {
  up: (db) => migrate(db, `
    ALTER TABLE training_plans ADD CONSTRAINT tp_owner_uq UNIQUE (id,user_id);
    ALTER TABLE workouts ADD CONSTRAINT w_plan_uq UNIQUE (id,plan_id);
    ALTER TABLE workout_exercises ADD CONSTRAINT we_workout_uq UNIQUE (id,workout_id);
    CREATE TABLE workout_sessions (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id uuid NOT NULL,
      plan_id uuid NOT NULL,
      workout_id uuid NOT NULL,
      session_uuid uuid NOT NULL,
      cycle_number integer NOT NULL CHECK (cycle_number > 0),
      version bigint NOT NULL DEFAULT 1 CHECK (version > 0),
      started_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      finished_at timestamptz,
      discarded_at timestamptz,
      created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      status text NOT NULL DEFAULT 'active',
      advance_reason text NOT NULL DEFAULT 'none',
      CONSTRAINT ws_plan_owner_fk FOREIGN KEY (plan_id,user_id) REFERENCES training_plans(id,user_id) ON UPDATE RESTRICT ON DELETE RESTRICT,
      CONSTRAINT ws_workout_plan_fk FOREIGN KEY (workout_id,plan_id) REFERENCES workouts(id,plan_id) ON UPDATE RESTRICT ON DELETE RESTRICT,
      CONSTRAINT ws_owner_uuid_uq UNIQUE (user_id,session_uuid),
      CONSTRAINT ws_id_workout_uq UNIQUE (id,workout_id),
      CONSTRAINT ws_dates_ck CHECK (finished_at >= started_at AND discarded_at >= started_at),
      CONSTRAINT ws_state_ck CHECK (
        (status='active' AND finished_at IS NULL AND discarded_at IS NULL AND advance_reason='none') OR
        (status='finished' AND finished_at IS NOT NULL AND discarded_at IS NULL AND advance_reason IN ('finish','none')) OR
        (status='discarded' AND discarded_at IS NOT NULL AND finished_at IS NULL AND advance_reason='none')
      )
    );
    CREATE UNIQUE INDEX ws_active_plan_uq ON workout_sessions(plan_id) WHERE status='active';
    CREATE UNIQUE INDEX ws_advance_uq ON workout_sessions(plan_id,cycle_number,workout_id) WHERE advance_reason <> 'none';
    CREATE INDEX ws_history_idx ON workout_sessions(user_id,plan_id,started_at DESC,id DESC);
    CREATE INDEX ws_workout_idx ON workout_sessions(workout_id,cycle_number DESC,id);
    CREATE FUNCTION tf_guard_session() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      IF (to_jsonb(OLD) - ARRAY['version','updated_at','status','advance_reason','finished_at','discarded_at'])
          IS DISTINCT FROM
         (to_jsonb(NEW) - ARRAY['version','updated_at','status','advance_reason','finished_at','discarded_at'])
         OR (OLD.status <> 'active' AND
           (OLD.status,OLD.advance_reason,OLD.finished_at,OLD.discarded_at)
           IS DISTINCT FROM (NEW.status,NEW.advance_reason,NEW.finished_at,NEW.discarded_at))
         OR NEW.version <> OLD.version + 1 THEN
        RAISE EXCEPTION 'Transición deportiva inválida' USING ERRCODE='23514', CONSTRAINT='ws_transition_ck';
      END IF;
      RETURN NEW;
    END; $$;
    CREATE TRIGGER ws_transition BEFORE UPDATE ON workout_sessions
      FOR EACH ROW EXECUTE FUNCTION tf_guard_session();
    ALTER TABLE exercise_history
      DROP COLUMN session_uuid,
      ADD COLUMN workout_id uuid NOT NULL,
      ADD COLUMN workout_session_id uuid NOT NULL,
      ADD CONSTRAINT eh_session_workout_fk FOREIGN KEY (workout_session_id,workout_id)
        REFERENCES workout_sessions(id,workout_id) ON UPDATE RESTRICT ON DELETE RESTRICT,
      ADD CONSTRAINT eh_programmed_workout_fk FOREIGN KEY (workout_exercise_id,workout_id)
        REFERENCES workout_exercises(id,workout_id) ON UPDATE RESTRICT ON DELETE RESTRICT,
      ADD CONSTRAINT eh_session_slot_uq UNIQUE (workout_session_id,workout_exercise_id,set_number);
  `),
  down: (db) => migrate(db, `
    ALTER TABLE exercise_history DROP COLUMN workout_session_id, DROP COLUMN workout_id,
      ADD COLUMN session_uuid uuid NOT NULL;
    CREATE UNIQUE INDEX exercise_history_session_exercise_set_unique_idx
      ON exercise_history(session_uuid,workout_exercise_id,set_number);
    DROP TABLE workout_sessions;
    DROP FUNCTION tf_guard_session();
    ALTER TABLE workout_exercises DROP CONSTRAINT we_workout_uq;
    ALTER TABLE workouts DROP CONSTRAINT w_plan_uq;
    ALTER TABLE training_plans DROP CONSTRAINT tp_owner_uq;
  `, true),
};
