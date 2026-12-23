module.exports = {
  async up({ sequelize }) {
    await sequelize.transaction(async transaction => {
      await sequelize.query(`
        CREATE TABLE exercise_session_notes (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          workout_session_id UUID NOT NULL,
          workout_id UUID NOT NULL,
          workout_exercise_id UUID NOT NULL,
          comment VARCHAR(1000) NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
          CONSTRAINT esn_session_workout_fk FOREIGN KEY (workout_session_id, workout_id)
            REFERENCES workout_sessions(id, workout_id) ON UPDATE RESTRICT ON DELETE RESTRICT,
          CONSTRAINT esn_programmed_workout_fk FOREIGN KEY (workout_exercise_id, workout_id)
            REFERENCES workout_exercises(id, workout_id) ON UPDATE RESTRICT ON DELETE RESTRICT,
          CONSTRAINT esn_session_exercise_uq UNIQUE (workout_session_id, workout_exercise_id),
          CONSTRAINT esn_comment_ck CHECK (char_length(comment) BETWEEN 1 AND 1000
            AND strpos(comment, chr(13)) = 0
            AND btrim(comment, ' ' || chr(9) || chr(10) || chr(11) || chr(12) || chr(160)
              || chr(5760) || chr(8192) || chr(8193) || chr(8194) || chr(8195) || chr(8196) || chr(8197) || chr(8198) || chr(8199) || chr(8200) || chr(8201) || chr(8202) || chr(8232) || chr(8233) || chr(8239)
              || chr(8287) || chr(12288) || chr(65279)) <> '')
        );
        CREATE INDEX esn_exercise_session_idx ON exercise_session_notes(workout_exercise_id, workout_session_id);
      `, { transaction });
    });
  },

  async down({ sequelize }) {
    await sequelize.transaction(async transaction => {
      await sequelize.query("LOCK TABLE exercise_session_notes IN ACCESS EXCLUSIVE MODE", { transaction });
      const [rows] = await sequelize.query("SELECT 1 FROM exercise_session_notes LIMIT 1", { transaction });
      if (rows.length) throw new Error("Hay comentarios personales. Reversión cancelada.");
      await sequelize.query("DROP TABLE exercise_session_notes", { transaction });
    });
  },
};
