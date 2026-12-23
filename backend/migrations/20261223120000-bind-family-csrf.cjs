"use strict";

function apply(db, sql) {
  return db.sequelize.transaction(transaction => db.sequelize.query(sql, { transaction }));
}

module.exports = {
  up(db) {
    return apply(db, `
      ALTER TABLE session_families
        ADD COLUMN csrf_token_hash varchar(64),
        ADD CONSTRAINT session_families_csrf_hash_check
          CHECK (csrf_token_hash ~ '^[0-9a-f]{64}$');

      ALTER TABLE user_sessions
        ADD COLUMN csrf_bound boolean NOT NULL DEFAULT false;
    `);
  },

  down(db) {
    return apply(db, `
      LOCK TABLE session_families, user_sessions IN ACCESS EXCLUSIVE MODE;
      DO $$
      BEGIN
        IF EXISTS (SELECT 1 FROM session_families WHERE csrf_token_hash IS NOT NULL)
          OR EXISTS (SELECT 1 FROM user_sessions WHERE csrf_bound)
        THEN
          RAISE EXCEPTION 'No se puede retirar el vínculo CSRF de sesiones existentes';
        END IF;
      END
      $$;
      ALTER TABLE user_sessions DROP COLUMN csrf_bound;
      ALTER TABLE session_families DROP COLUMN csrf_token_hash;
    `);
  },
};
