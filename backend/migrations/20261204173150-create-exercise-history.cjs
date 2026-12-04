"use strict";

// ======================================================
// MIGRACIÓN: CREACIÓN DE LA TABLA EXERCISE_HISTORY
// ======================================================

module.exports = {
  async up(queryInterface, Sequelize) {
    try {
      // Ejecutamos la migración mediante una transacción.
      await queryInterface.sequelize.transaction(async (transaction) => {
        try {
          // BLOQUE 1: CREACIÓN DE LA TABLA.
          await queryInterface.createTable(
            "exercise_history",
            {
              // Identificador único del registro.
              id: {
                type: Sequelize.UUID,
                primaryKey: true,
                allowNull: false,
                defaultValue: Sequelize.literal("gen_random_uuid()"),
              },

              // Ejercicio asignado a la sesión.
              workout_exercise_id: {
                type: Sequelize.UUID,
                allowNull: false,
                references: {
                  model: "workout_exercises",
                  key: "id",
                },
                onUpdate: "CASCADE",
                onDelete: "RESTRICT",
              },

              // Identificador de la ejecución del entrenamiento.
              session_uuid: {
                type: Sequelize.UUID,
                allowNull: false,
              },

              // Número de serie realizada.
              set_number: {
                type: Sequelize.INTEGER,
                allowNull: false,
              },

              // Peso utilizado en kilogramos.
              weight_kg: {
                type: Sequelize.DECIMAL(6, 2),
                allowNull: true,
              },

              // Repeticiones realizadas.
              reps: {
                type: Sequelize.INTEGER,
                allowNull: true,
              },

              // Duración del ejercicio.
              duration_seconds: {
                type: Sequelize.INTEGER,
                allowNull: true,
              },

              // Distancia recorrida.
              distance_meters: {
                type: Sequelize.INTEGER,
                allowNull: true,
              },

              // Esfuerzo percibido por el usuario.
              rpe: {
                type: Sequelize.DECIMAL(3, 1),
                allowNull: false,
              },

              // Fecha de realización del ejercicio.
              performed_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
              },

              // Fecha de creación del registro.
              created_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
              },

              // Fecha de actualización del registro.
              updated_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
              },
            },
            { transaction }
          );

          // BLOQUE 2: RESTRICCIONES DE LOS CAMPOS.
          await queryInterface.sequelize.query(
            `
            ALTER TABLE exercise_history
              ADD CONSTRAINT exercise_history_set_number_check
                CHECK (set_number > 0),
              ADD CONSTRAINT exercise_history_weight_check
                CHECK (weight_kg >= 0),
              ADD CONSTRAINT exercise_history_reps_check
                CHECK (reps >= 0),
              ADD CONSTRAINT exercise_history_duration_check
                CHECK (duration_seconds > 0),
              ADD CONSTRAINT exercise_history_distance_check
                CHECK (distance_meters >= 0),
              ADD CONSTRAINT exercise_history_rpe_check
                CHECK (rpe BETWEEN 1 AND 10);
            `,
            { transaction }
          );

          // BLOQUE 3: EVITAMOS REGISTROS DE SERIES DUPLICADOS.
          await queryInterface.addIndex(
            "exercise_history",
            ["session_uuid", "workout_exercise_id", "set_number"],
            {
              unique: true,
              name: "exercise_history_session_exercise_set_unique_idx",
              transaction,
            }
          );

          // BLOQUE 4: ÍNDICE PARA CONSULTAR EL HISTORIAL.
          await queryInterface.addIndex(
            "exercise_history",
            ["workout_exercise_id", "performed_at"],
            {
              name: "exercise_history_exercise_performed_idx",
              transaction,
            }
          );

        } catch (error) {
          throw error;
        }
      });

    } catch (error) {
      throw error;
    }
  },

  // BLOQUE 5: REVERSIÓN DE LA MIGRACIÓN.
  async down(queryInterface) {
    try {
      await queryInterface.dropTable("exercise_history");
    } catch (error) {
      throw error;
    }
  },
};