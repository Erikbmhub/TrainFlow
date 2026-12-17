import { test, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { sequelize } from "../../src/config/database.js";
import User from "../../src/models/user.model.js";
import { register } from "../../src/services/auth.service.js";

// ========================================
// PROTECCIÓN DEL ENTORNO
// ========================================

const DEVELOPMENT_HOST =
  "ep-noisy-butterfly-bgapsdet.c-9.eu-central-1.aws.neon.tech";

const databaseUrl = new URL(process.env.DATABASE_URL);

if (process.env.TF023_DISPOSABLE) {
  const { verifyDisposable } = await import("../helpers/disposable.js");
  await verifyDisposable(sequelize);
} else if (databaseUrl.hostname !== DEVELOPMENT_HOST) {
  throw new Error(
    "Operación bloqueada: los tests de integración solo pueden ejecutarse en development.",
  );
}

// ========================================
// DATOS DE PRUEBA
// ========================================

function createUserData(overrides = {}) {
  const uniqueId = randomUUID().replace(/-/g, "").slice(0, 8);

  return {
    username: `Tst${uniqueId}`,
    email: `test-${uniqueId}@example.com`,
    password_hash: "hash_de_prueba",
    ...overrides,
  };
}

// ========================================
// TRANSACCIONES DE PRUEBA
// ========================================

async function withRollback(callback) {
  const transaction = await sequelize.transaction();

  try {
    await callback(transaction);
  } finally {
    await transaction.rollback();
  }
}

// ========================================
// VALIDACIÓN DE ERRORES POSTGRESQL
// ========================================

function expectDatabaseError(code, constraint) {
  return (error) => {
    assert.equal(error.parent?.code, code);
    assert.equal(error.parent?.constraint, constraint);

    return true;
  };
}

// ========================================
// CONEXIÓN
// ========================================

test("Conecta correctamente con el entorno PostgreSQL de pruebas", async () => {
  await assert.doesNotReject(sequelize.authenticate());
});

// ========================================
// CREACIÓN DE USUARIOS
// ========================================

test("Permite crear un usuario válido", async () => {
  await withRollback(async (transaction) => {
    const data = createUserData();

    const user = await User.create(data, { transaction });

    assert.ok(user.id);
    assert.equal(user.username, data.username);
    assert.equal(user.email, data.email);
    assert.equal(user.role, "user");
    assert.equal(user.subscription_type, "free");
    assert.equal(user.is_active, true);
    assert.equal(user.email_verified, false);
    assert.equal(user.profile_image_url, null);
  });
});

// ========================================
// ÍNDICES ÚNICOS
// ========================================

test("Rechaza un username duplicado", async () => {
  await withRollback(async (transaction) => {
    const data = createUserData();

    await User.create(data, { transaction });

    await assert.rejects(
      User.create(createUserData({ username: data.username }), { transaction }),
      expectDatabaseError("23505", "users_username_lower_unique_idx"),
    );
  });
});

test("Rechaza usernames duplicados con distintas mayúsculas", async () => {
  await withRollback(async (transaction) => {
    const data = createUserData();

    await User.create(data, { transaction });

    await assert.rejects(
      User.create(
        createUserData({
          username: data.username.toUpperCase(),
        }),
        { transaction },
      ),
      expectDatabaseError("23505", "users_username_lower_unique_idx"),
    );
  });
});

test("Rechaza un email duplicado", async () => {
  await withRollback(async (transaction) => {
    const data = createUserData();

    await User.create(data, { transaction });

    await assert.rejects(
      User.create(createUserData({ email: data.email.toUpperCase() }), {
        transaction,
      }),
      expectDatabaseError("23505", "users_email_key"),
    );
  });
});

test("Rechaza un Google ID duplicado", async () => {
  await withRollback(async (transaction) => {
    const googleId = randomUUID();

    await User.create(
      createUserData({
        password_hash: null,
        google_id: googleId,
      }),
      { transaction },
    );

    await assert.rejects(
      User.create(
        createUserData({
          password_hash: null,
          google_id: googleId,
        }),
        { transaction },
      ),
      expectDatabaseError("23505", "users_google_id_key"),
    );
  });
});

// ========================================
// RESTRICCIONES DE POSTGRESQL
// ========================================

test("PostgreSQL rechaza un username con símbolos prohibidos", async () => {
  await withRollback(async (transaction) => {
    await assert.rejects(
      User.create(createUserData({ username: "Test@123" }), {
        transaction,
        validate: false,
      }),
      expectDatabaseError("23514", "users_username_format_check"),
    );
  });
});

test("PostgreSQL rechaza usernames con menos de tres letras", async () => {
  await withRollback(async (transaction) => {
    await assert.rejects(
      User.create(createUserData({ username: "AB123" }), {
        transaction,
        validate: false,
      }),
      expectDatabaseError("23514", "users_username_format_check"),
    );
  });
});

test("PostgreSQL rechaza un rol incorrecto", async () => {
  await withRollback(async (transaction) => {
    await assert.rejects(
      User.create(createUserData({ role: "superadmin" }), {
        transaction,
        validate: false,
      }),
      expectDatabaseError("23514", "users_role_check"),
    );
  });
});

test("PostgreSQL rechaza una suscripción incorrecta", async () => {
  await withRollback(async (transaction) => {
    await assert.rejects(
      User.create(createUserData({ subscription_type: "gold" }), {
        transaction,
        validate: false,
      }),
      expectDatabaseError("23514", "users_subscription_type_check"),
    );
  });
});

test("PostgreSQL rechaza usuarios sin método de autenticación", async () => {
  await withRollback(async (transaction) => {
    await assert.rejects(
      User.create(
        createUserData({
          password_hash: null,
          google_id: null,
        }),
        { transaction, validate: false },
      ),
      expectDatabaseError("23514", "users_auth_method_check"),
    );
  });
});

test("PostgreSQL rechaza un hash vacío", async () => {
  await withRollback(async (transaction) => {
    await assert.rejects(
      User.create(createUserData({ password_hash: "" }), {
        transaction,
        validate: false,
      }),
      expectDatabaseError("23514", "users_auth_method_check"),
    );
  });
});

test("PostgreSQL rechaza un email sin normalizar", async () => {
  await withRollback(async (transaction) => {
    const data = createUserData();

    await assert.rejects(
      sequelize.query(
        `INSERT INTO users (username, email, password_hash)
         VALUES (:username, :email, :password_hash)`,
        {
          replacements: {
            ...data,
            email: data.email.toUpperCase(),
          },
          transaction,
        },
      ),
      expectDatabaseError("23514", "users_email_normalized_check"),
    );
  });
});

// ========================================
// SCOPES Y SERIALIZACIÓN SEGURA
// ========================================

test("defaultScope excluye password_hash y google_id", async () => {
  await withRollback(async (transaction) => {
    const user = await User.create(
      createUserData({ google_id: randomUUID() }),
      { transaction },
    );

    const result = await User.findByPk(user.id, {
      transaction,
    });

    assert.ok(result);
    assert.equal(result.password_hash, undefined);
    assert.equal(result.google_id, undefined);
  });
});

test("withPassword permite recuperar el hash", async () => {
  await withRollback(async (transaction) => {
    const user = await User.create(createUserData(), { transaction });

    const result = await User.scope("withPassword").findByPk(user.id, {
      transaction,
    });

    assert.ok(result);
    assert.equal(result.password_hash, "hash_de_prueba");
    assert.equal(result.google_id, undefined);
  });
});

test("toJSON protege el hash incluso usando withPassword", async () => {
  await withRollback(async (transaction) => {
    const user = await User.create(createUserData(), { transaction });

    const result = await User.scope("withPassword").findByPk(user.id, {
      transaction,
    });

    const json = result.toJSON();

    assert.equal("password_hash" in json, false);
    assert.equal("google_id" in json, false);
  });
});

// ========================================
// COMPROBACIÓN DEL ROLLBACK
// ========================================

test("El rollback elimina los usuarios de prueba", async () => {
  const data = createUserData();

  await withRollback(async (transaction) => {
    await User.create(data, { transaction });
  });

  const result = await User.findOne({
    where: { email: data.email },
  });

  assert.equal(result, null);
});

test("El registro revierte la creación del usuario si falla el JWT", async () => {
  const originalSecret = process.env.JWT_SECRET;
  const data = createUserData();

  try {
    delete process.env.JWT_SECRET;

    await assert.rejects(
      register({
        username: data.username,
        email: data.email,
        password: "Prueba2026!",
      }),
      /JWT_SECRET no está configurado correctamente/,
    );

    const user = await User.findOne({
      where: { email: data.email },
    });

    assert.equal(user, null);
  } finally {
    if (originalSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = originalSecret;
    }

    await User.destroy({
      where: { email: data.email },
    });
  }
});

// ========================================
// CIERRE DE CONEXIONES
// ========================================

after(async () => {
  await sequelize.close();
});
