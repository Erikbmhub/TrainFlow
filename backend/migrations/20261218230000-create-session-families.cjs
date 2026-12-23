"use strict";

function apply(db, sql) {
  return db.sequelize.transaction(transaction => db.sequelize.query(sql, { transaction }));
}

module.exports = {
  up(db) {
    return apply(db, `
      CREATE TABLE session_families (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id uuid NOT NULL REFERENCES users(id) ON UPDATE CASCADE ON DELETE CASCADE,
        created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        revoked_at timestamptz,
        updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT session_families_id_user_key UNIQUE (id, user_id),
        CONSTRAINT session_families_chronology_check CHECK (
          created_at <= updated_at AND
          (revoked_at IS NULL OR revoked_at BETWEEN created_at AND updated_at)
        )
      );
      CREATE INDEX session_families_user_id_idx ON session_families (user_id);

      ALTER TABLE user_sessions
        ADD COLUMN family_id uuid,
        ADD COLUMN revocation_reason varchar(16);

      -- M2: una familia terminal distinta por fila, sin inferir parentesco.
      -- Conservar revocaciones existentes; una cronología imposible aborta el UP.
      UPDATE user_sessions SET
        family_id = gen_random_uuid(),
        revoked_at = COALESCE(revoked_at, statement_timestamp()),
        revocation_reason = 'historical',
        updated_at = GREATEST(updated_at, revoked_at, statement_timestamp());

      INSERT INTO session_families (id, user_id, created_at, revoked_at, updated_at)
        SELECT family_id, user_id, created_at, revoked_at, updated_at FROM user_sessions;

      ALTER TABLE user_sessions
        ALTER COLUMN family_id SET NOT NULL,
        ADD CONSTRAINT user_sessions_family_owner_fkey FOREIGN KEY (family_id, user_id)
          REFERENCES session_families (id, user_id),
        ADD CONSTRAINT user_sessions_revocation_pair_check CHECK (
          (revoked_at IS NULL) = (revocation_reason IS NULL)
        ),
        ADD CONSTRAINT user_sessions_reason_check CHECK (
          revocation_reason IS NULL OR revocation_reason IN ('rotated', 'logout', 'historical')
        );

      CREATE INDEX user_sessions_family_id_idx ON user_sessions (family_id);
      CREATE UNIQUE INDEX user_sessions_one_open_per_family
        ON user_sessions (family_id) WHERE revoked_at IS NULL;
    `);
  },

  down(db) {
    return apply(db, `
      LOCK TABLE session_families, user_sessions IN ACCESS EXCLUSIVE MODE;
      -- El esquema anterior solo consulta la revocación de la generación.
      UPDATE user_sessions AS s SET
        revoked_at = GREATEST(s.created_at, f.revoked_at),
        revocation_reason = 'logout',
        updated_at = GREATEST(s.created_at, s.updated_at, f.revoked_at, clock_timestamp())
      FROM session_families AS f
      WHERE (s.family_id, s.user_id) = (f.id, f.user_id)
        AND f.revoked_at IS NOT NULL AND s.revoked_at IS NULL;

      -- PostgreSQL retira también índices y restricciones de las columnas eliminadas.
      ALTER TABLE user_sessions DROP COLUMN family_id, DROP COLUMN revocation_reason;
      DROP TABLE session_families;
    `);
  },
};
