"use strict";

module.exports = {
  // UP: crea la tabla y sus restricciones.
  async up(queryInterface, Sequelize) {
    // Iniciamos una transacción.
    await queryInterface.sequelize.transaction(async (transaction) => {
      // Creamos la tabla workout_exercises.
      await queryInterface.createTable(
        "workout_exercises",
        {
          // Identificador único UUID v4.
          id: {
            type: Sequelize.UUID,
            primaryKey: true,
            defaultValue: Sequelize.literal("gen_random_uuid()"),
            allowNull: false,
          },

          // Clave foránea del entrenamiento.
          workout_id: {
            type: Sequelize.UUID,
            allowNull: false,
            references: {
              model: "workouts",
              key: "id",
            },
            onUpdate: "CASCADE",
            onDelete: "RESTRICT",
          },

          // Clave foránea del ejercicio del catálogo.
          exercise_id: {
            type: Sequelize.UUID,
            allowNull: false,
            references: {
              model: "exercises",
              key: "id",
            },
            onUpdate: "CASCADE",
            onDelete: "RESTRICT",
          },

          // Orden de ejecución del ejercicio.
          exercise_order: {
            type: Sequelize.INTEGER,
            allowNull: false,
          },

          // Bloque deportivo.
          block_type: {
            type: Sequelize.STRING(30),
            allowNull: false,
          },

          // Número de series programadas.
          sets: {
            type: Sequelize.INTEGER,
            allowNull: false,
          },

          // Número de repeticiones por serie.
          reps: {
            type: Sequelize.INTEGER,
            allowNull: true,
          },

          // Descanso entre series en segundos.
          rest_seconds: {
            type: Sequelize.INTEGER,
            allowNull: true,
          },

          // Duración objetivo en segundos.
          duration_seconds: {
            type: Sequelize.INTEGER,
            allowNull: true,
          },

          // Distancia objetivo en metros.
          distance_meters: {
            type: Sequelize.INTEGER,
            allowNull: true,
          },

          // Nivel de esfuerzo percibido objetivo.
          target_rpe: {
            type: Sequelize.DECIMAL(3, 1),
            allowNull: true,
          },

          // Indicaciones específicas del ejercicio.
          notes: {
            type: Sequelize.TEXT,
            allowNull: true,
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

      // Restricción: orden de ejecución mayor que cero.
      await queryInterface.addConstraint("workout_exercises", {
        fields: ["exercise_order"],
        type: "check",
        name: "workout_exercises_order_check",
        where: {
          exercise_order: {
            [Sequelize.Op.gt]: 0,
          },
        },
        transaction,
      });

      // Restricción: bloques deportivos permitidos.
      await queryInterface.addConstraint("workout_exercises", {
        fields: ["block_type"],
        type: "check",
        name: "workout_exercises_block_type_check",
        where: {
          block_type: {
            [Sequelize.Op.in]: [
              "warmup",
              "power",
              "main",
              "accessory",
              "conditioning",
              "cooldown",
            ],
          },
        },
        transaction,
      });

      // Restricción: número de series mayor que cero.
      await queryInterface.addConstraint("workout_exercises", {
        fields: ["sets"],
        type: "check",
        name: "workout_exercises_sets_check",
        where: {
          sets: {
            [Sequelize.Op.gt]: 0,
          },
        },
        transaction,
      });

      // Restricción: repeticiones mayores que cero.
      await queryInterface.addConstraint("workout_exercises", {
        fields: ["reps"],
        type: "check",
        name: "workout_exercises_reps_check",
        where: {
          reps: {
            [Sequelize.Op.gt]: 0,
          },
        },
        transaction,
      });

      // Restricción: descanso igual o mayor que cero.
      await queryInterface.addConstraint("workout_exercises", {
        fields: ["rest_seconds"],
        type: "check",
        name: "workout_exercises_rest_seconds_check",
        where: {
          rest_seconds: {
            [Sequelize.Op.gte]: 0,
          },
        },
        transaction,
      });

      // Restricción: duración mayor que cero.
      await queryInterface.addConstraint("workout_exercises", {
        fields: ["duration_seconds"],
        type: "check",
        name: "workout_exercises_duration_check",
        where: {
          duration_seconds: {
            [Sequelize.Op.gt]: 0,
          },
        },
        transaction,
      });

      // Restricción: distancia mayor que cero.
      await queryInterface.addConstraint("workout_exercises", {
        fields: ["distance_meters"],
        type: "check",
        name: "workout_exercises_distance_check",
        where: {
          distance_meters: {
            [Sequelize.Op.gt]: 0,
          },
        },
        transaction,
      });

      // Restricción: RPE objetivo entre 1 y 10.
      await queryInterface.addConstraint("workout_exercises", {
        fields: ["target_rpe"],
        type: "check",
        name: "workout_exercises_target_rpe_check",
        where: {
          target_rpe: {
            [Sequelize.Op.between]: [1, 10],
          },
        },
        transaction,
      });

      // Evitamos duplicar posiciones dentro del entrenamiento.
      await queryInterface.addIndex(
        "workout_exercises",
        ["workout_id", "exercise_order"],
        {
          name: "workout_exercises_workout_order_unique_idx",
          unique: true,
          transaction,
        }
      );

      // Facilitamos las búsquedas por ejercicio del catálogo.
      await queryInterface.addIndex(
        "workout_exercises",
        ["exercise_id"],
        {
          name: "workout_exercises_exercise_id_idx",
          transaction,
        }
      );
    });
  },

  // DOWN: elimina la tabla y revierte la migración.
  async down(queryInterface) {
    await queryInterface.dropTable("workout_exercises");
  },
};