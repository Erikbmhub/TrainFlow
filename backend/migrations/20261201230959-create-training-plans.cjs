"use strict";

module.exports = {
  // UP: crea la tabla y sus restricciones.
  async up(queryInterface, Sequelize) {
    // Iniciamos una transacción.
    await queryInterface.sequelize.transaction(async (transaction) => {
      // Creamos la tabla training_plans.
      await queryInterface.createTable(
        "training_plans",
        {
          // Identificador único UUID v4.
          id: {
            type: Sequelize.UUID,
            primaryKey: true,
            defaultValue: Sequelize.literal("gen_random_uuid()"),
            allowNull: false,
          },

          // Nombre del plan.
          name: {
            type: Sequelize.STRING(150),
            allowNull: false,
          },

          // Sexo seleccionado.
          gender: {
            type: Sequelize.STRING(20),
            allowNull: false,
          },

          // Objetivo deportivo.
          goal: {
            type: Sequelize.STRING(30),
            allowNull: false,
          },

          // Duración de cada entrenamiento.
          session_minutes: {
            type: Sequelize.INTEGER,
            allowNull: false,
          },

          // Días de entrenamiento por ciclo.
          days_per_cycle: {
            type: Sequelize.INTEGER,
            allowNull: false,
          },

          // Estado actual del plan.
          status: {
            type: Sequelize.STRING(20),
            allowNull: false,
            defaultValue: "active",
          },

          // Fecha de creación.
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

      // Restricción: valores permitidos para gender.
      await queryInterface.addConstraint("training_plans", {
        fields: ["gender"],
        type: "check",
        name: "training_plans_gender_check",
        where: {
          gender: {
            [Sequelize.Op.in]: ["male", "female"],
          },
        },
        transaction,
      });

      // Restricción: objetivos deportivos permitidos.
      await queryInterface.addConstraint("training_plans", {
        fields: ["goal"],
        type: "check",
        name: "training_plans_goal_check",
        where: {
          goal: {
            [Sequelize.Op.in]: ["strength", "hybrid"],
          },
        },
        transaction,
      });

      // Restricción: sesiones de 60 o 90 minutos.
      await queryInterface.addConstraint("training_plans", {
        fields: ["session_minutes"],
        type: "check",
        name: "training_plans_session_minutes_check",
        where: {
          session_minutes: {
            [Sequelize.Op.in]: [60, 90],
          },
        },
        transaction,
      });

      // Restricción: ciclos de 3 o 4 días.
      await queryInterface.addConstraint("training_plans", {
        fields: ["days_per_cycle"],
        type: "check",
        name: "training_plans_days_per_cycle_check",
        where: {
          days_per_cycle: {
            [Sequelize.Op.in]: [3, 4],
          },
        },
        transaction,
      });

      // Restricción: estados permitidos.
      await queryInterface.addConstraint("training_plans", {
        fields: ["status"],
        type: "check",
        name: "training_plans_status_check",
        where: {
          status: {
            [Sequelize.Op.in]: [
              "active",
              "paused",
              "completed",
              "abandoned",
            ],
          },
        },
        transaction,
      });

      // Índice único parcial: solo permite un plan activo.
      await queryInterface.addIndex("training_plans", ["status"], {
        name: "training_plans_single_active_idx",
        unique: true,
        where: {
          status: "active",
        },
        transaction,
      });
    });
  },

  // DOWN: elimina la tabla y revierte la migración.
  async down(queryInterface) {
    await queryInterface.dropTable("training_plans");
  },
};