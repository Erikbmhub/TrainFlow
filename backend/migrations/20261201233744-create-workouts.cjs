"use strict";

module.exports = {
  // UP: crea la tabla y sus restricciones.
  async up(queryInterface, Sequelize) {
    // Iniciamos una transacción.
    await queryInterface.sequelize.transaction(async (transaction) => {
      // Creamos la tabla workouts.
      await queryInterface.createTable(
        "workouts",
        {
          // Identificador único UUID v4.
          id: {
            type: Sequelize.UUID,
            primaryKey: true,
            defaultValue: Sequelize.literal("gen_random_uuid()"),
            allowNull: false,
          },

          // Clave foránea del plan de entrenamiento.
          plan_id: {
            type: Sequelize.UUID,
            allowNull: false,
            references: {
              model: "training_plans",
              key: "id",
            },
            onUpdate: "CASCADE",
            onDelete: "RESTRICT",
          },

          // Nombre del entrenamiento.
          name: {
            type: Sequelize.STRING(150),
            allowNull: false,
          },

          // Descripción y objetivo deportivo.
          description: {
            type: Sequelize.TEXT,
            allowNull: true,
          },

          // Posición del día dentro del ciclo.
          day_number: {
            type: Sequelize.INTEGER,
            allowNull: false,
          },

          // Duración estimada en minutos.
          estimated_minutes: {
            type: Sequelize.INTEGER,
            allowNull: false,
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

      // Restricción: número de día entre 1 y 4.
      await queryInterface.addConstraint("workouts", {
        fields: ["day_number"],
        type: "check",
        name: "workouts_day_number_check",
        where: {
          day_number: {
            [Sequelize.Op.between]: [1, 4],
          },
        },
        transaction,
      });

      // Restricción: duración entre 1 y 90 minutos.
      await queryInterface.addConstraint("workouts", {
        fields: ["estimated_minutes"],
        type: "check",
        name: "workouts_estimated_minutes_check",
        where: {
          estimated_minutes: {
            [Sequelize.Op.between]: [1, 90],
          },
        },
        transaction,
      });

      // Evitamos duplicar días dentro del mismo plan.
      await queryInterface.addIndex(
        "workouts",
        ["plan_id", "day_number"],
        {
          name: "workouts_plan_day_unique_idx",
          unique: true,
          transaction,
        }
      );
    });
  },

  // DOWN: elimina la tabla y revierte la migración.
  async down(queryInterface) {
    await queryInterface.dropTable("workouts");
  },
};