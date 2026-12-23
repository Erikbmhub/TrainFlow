"use strict";

function apply(db, sql) {
  return db.sequelize.transaction(transaction => db.sequelize.query(sql, { transaction }));
}

module.exports = {
  up(db) {
    return apply(db, `
      ALTER TABLE exercises ADD COLUMN legacy boolean NOT NULL DEFAULT false,
        ADD COLUMN automatic boolean NOT NULL DEFAULT false;
      ALTER TABLE training_plans ADD COLUMN level varchar(16),
        DROP CONSTRAINT training_plans_days_per_cycle_check,
        ADD CONSTRAINT training_plans_days_per_cycle_check CHECK (
          (level IS NULL AND days_per_cycle IN (3,4)) OR
          (level IS NOT NULL AND level IN ('beginner','intermediate','expert')
            AND days_per_cycle BETWEEN CASE WHEN level='expert' THEN 4 ELSE 3 END AND 6));
      ALTER TABLE workouts DROP CONSTRAINT workouts_day_number_check,
        ADD CONSTRAINT workouts_day_number_check CHECK (day_number BETWEEN 1 AND 6);
      ALTER TABLE workout_exercises ADD COLUMN schedule jsonb
        CHECK (schedule IS NULL OR (jsonb_typeof(schedule)='array' AND jsonb_array_length(schedule)=12));
    `);
  },
  down(db) {
    return apply(db, `
      LOCK TABLE training_plans, workout_exercises IN ACCESS EXCLUSIVE MODE;
      DO $$ BEGIN
        IF EXISTS(SELECT FROM training_plans WHERE level IS NOT NULL)
          OR EXISTS(SELECT FROM workout_exercises WHERE schedule IS NOT NULL)
          THEN RAISE EXCEPTION 'Existen prescripciones V1'; END IF;
      END $$;
      ALTER TABLE workout_exercises DROP COLUMN schedule;
      ALTER TABLE workouts DROP CONSTRAINT workouts_day_number_check,
        ADD CONSTRAINT workouts_day_number_check CHECK (day_number BETWEEN 1 AND 4);
      ALTER TABLE training_plans DROP CONSTRAINT training_plans_days_per_cycle_check,
        DROP COLUMN level, ADD CONSTRAINT training_plans_days_per_cycle_check CHECK (days_per_cycle IN (3,4));
      ALTER TABLE exercises DROP COLUMN legacy, DROP COLUMN automatic;
    `);
  },
};
