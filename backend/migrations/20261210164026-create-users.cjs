"use strict";

module.exports = {
  // UP: crea la tabla de usuarios y sus restricciones.
  async up(queryInterface, Sequelize) {
    // Iniciamos una transacción.
    await queryInterface.sequelize.transaction(async (transaction) => {
      // Creamos la tabla users.
      await queryInterface.createTable(
        "users",
        {
          // Identificador único UUID v4.
          id: {
            type: Sequelize.UUID,
            primaryKey: true,
            defaultValue: Sequelize.literal("gen_random_uuid()"),
            allowNull: false,
          },

          // Nombre de usuario de hasta 12 caracteres.
          username: {
            type: Sequelize.STRING(12),
            allowNull: false,
          },

          // Correo electrónico único.
          email: {
            type: Sequelize.STRING(255),
            allowNull: false,
            unique: true,
          },

          // Hash de la contraseña para autenticación local.
          password_hash: {
            type: Sequelize.STRING(255),
            allowNull: true,
          },

          // Identificador para autenticación mediante Google.
          google_id: {
            type: Sequelize.STRING(255),
            allowNull: true,
            unique: true,
          },

          // URL opcional de la fotografía de perfil.
          profile_image_url: {
            type: Sequelize.STRING(2048),
            allowNull: true,
            defaultValue: null,
          },

          // Rol del usuario dentro de la plataforma.
          role: {
            type: Sequelize.STRING(20),
            allowNull: false,
            defaultValue: "user",
          },

          // Nivel de suscripción del usuario.
          subscription_type: {
            type: Sequelize.STRING(20),
            allowNull: false,
            defaultValue: "free",
          },

          // Indica si la cuenta está habilitada.
          is_active: {
            type: Sequelize.BOOLEAN,
            allowNull: false,
            defaultValue: true,
          },

          // Indica si el correo ha sido verificado.
          email_verified: {
            type: Sequelize.BOOLEAN,
            allowNull: false,
            defaultValue: false,
          },

          // Fecha de creación de la cuenta.
          created_at: {
            type: Sequelize.DATE,
            allowNull: false,
            defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
          },

          // Fecha de última modificación.
          updated_at: {
            type: Sequelize.DATE,
            allowNull: false,
            defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
          },
        },
        { transaction }
      );

      // ========================================
      // RESTRICCIONES E ÍNDICES
      // ========================================

      // Restricción: formato del nombre de usuario.
      // Permite mayúsculas, minúsculas, números,
      // guion medio y guion bajo.
      // Mínimo 3 letras y máximo 12 caracteres.
      await queryInterface.sequelize.query(
        `ALTER TABLE users
         ADD CONSTRAINT users_username_format_check
         CHECK (
           username ~ '^[A-Za-z0-9_-]{3,12}$'
           AND username ~ '[A-Za-z].*[A-Za-z].*[A-Za-z]'
         );`,
        { transaction }
      );

      // Índice único insensible a mayúsculas y minúsculas.
      // Conserva el nombre original, pero evita duplicados
      // como Erik123, erik123 y ERIK123.
      await queryInterface.sequelize.query(
        `CREATE UNIQUE INDEX users_username_lower_unique_idx
         ON users (LOWER(username));`,
        { transaction }
      );

      // Restricción: correo electrónico normalizado.
      // Debe almacenarse en minúsculas, sin espacios
      // en los extremos y no puede estar vacío.
      await queryInterface.sequelize.query(
        `ALTER TABLE users
         ADD CONSTRAINT users_email_normalized_check
         CHECK (
           email = LOWER(BTRIM(email))
           AND CHAR_LENGTH(email) > 0
         );`,
        { transaction }
      );

      // Restricción: roles permitidos.
      await queryInterface.addConstraint("users", {
        fields: ["role"],
        type: "check",
        name: "users_role_check",
        where: {
          role: {
            [Sequelize.Op.in]: ["user", "admin"],
          },
        },
        transaction,
      });

      // Restricción: niveles de suscripción permitidos.
      await queryInterface.addConstraint("users", {
        fields: ["subscription_type"],
        type: "check",
        name: "users_subscription_type_check",
        where: {
          subscription_type: {
            [Sequelize.Op.in]: ["free", "premium"],
          },
        },
        transaction,
      });

      // Restricción: métodos de autenticación válidos.
      // Debe existir una contraseña, un identificador
      // de Google o ambos.
      // Ninguno puede contener una cadena vacía.
      await queryInterface.sequelize.query(
        `ALTER TABLE users
         ADD CONSTRAINT users_auth_method_check
         CHECK (
           (
             password_hash IS NOT NULL
             OR google_id IS NOT NULL
           )
           AND (
             password_hash IS NULL
             OR CHAR_LENGTH(BTRIM(password_hash)) > 0
           )
           AND (
             google_id IS NULL
             OR CHAR_LENGTH(BTRIM(google_id)) > 0
           )
         );`,
        { transaction }
      );
    });
  },

  // DOWN: elimina la tabla y revierte la migración.
  async down(queryInterface) {
    await queryInterface.dropTable("users");
  },
};