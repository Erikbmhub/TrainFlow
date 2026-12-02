"use strict";

module.exports = {
  // UP: crea la tabla y sus restricciones.
  async up(queryInterface, Sequelize) {
    // Iniciamos una transacción.
    await queryInterface.sequelize.transaction(async (transaction) => {
      // Creamos la tabla exercises.
      await queryInterface.createTable(
        "exercises",
        {
          // Identificador único UUID v4.
          id: {
            type: Sequelize.UUID,
            primaryKey: true,
            defaultValue: Sequelize.literal("gen_random_uuid()"),
            allowNull: false,
          },

          // Nombre del ejercicio en español.
          name: {
            type: Sequelize.STRING(150),
            allowNull: false,
          },

          // Descripción general del ejercicio.
          description: {
            type: Sequelize.TEXT,
            allowNull: true,
          },

          // Instrucciones de ejecución.
          instructions: {
            type: Sequelize.TEXT,
            allowNull: false,
          },

          // Categoría deportiva.
          category: {
            type: Sequelize.STRING(50),
            allowNull: false,
          },

          // Grupo muscular principal.
          primary_muscle: {
            type: Sequelize.STRING(50),
            allowNull: true,
          },

          // Grupos musculares secundarios.
          secondary_muscles: {
            type: Sequelize.JSONB,
            allowNull: true,
          },

          // Equipamiento necesario.
          equipment: {
            type: Sequelize.JSONB,
            allowNull: true,
          },

          // Nivel de dificultad.
          difficulty: {
            type: Sequelize.STRING(20),
            allowNull: true,
          },

          // Patrón de movimiento.
          movement_type: {
            type: Sequelize.STRING(50),
            allowNull: true,
          },

          // Tipo de registro deportivo.
          tracking_type: {
            type: Sequelize.STRING(30),
            allowNull: false,
          },

          // URL de la imagen.
          image_url: {
            type: Sequelize.TEXT,
            allowNull: true,
          },

          // URL del vídeo o animación.
          video_url: {
            type: Sequelize.TEXT,
            allowNull: true,
          },

          // Fuente original de los datos.
          source: {
            type: Sequelize.STRING(50),
            allowNull: true,
          },

          // Identificador externo del ejercicio.
          external_id: {
            type: Sequelize.STRING(100),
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

      // Restricción: categorías deportivas permitidas.
      await queryInterface.addConstraint("exercises", {
        fields: ["category"],
        type: "check",
        name: "exercises_category_check",
        where: {
          category: {
            [Sequelize.Op.in]: [
              "strength",
              "cardio",
              "power",
              "agility",
              "mobility",
              "flexibility",
            ],
          },
        },
        transaction,
      });

      // Restricción: niveles de dificultad permitidos.
      await queryInterface.addConstraint("exercises", {
        fields: ["difficulty"],
        type: "check",
        name: "exercises_difficulty_check",
        where: {
          difficulty: {
            [Sequelize.Op.in]: [
              "beginner",
              "intermediate",
              "advanced",
            ],
          },
        },
        transaction,
      });

      // Restricción: tipos de registro deportivo permitidos.
      await queryInterface.addConstraint("exercises", {
        fields: ["tracking_type"],
        type: "check",
        name: "exercises_tracking_type_check",
        where: {
          tracking_type: {
            [Sequelize.Op.in]: [
              "weight_reps",
              "reps",
              "time",
              "distance",
              "distance_time",
              "weight_distance",
              "weight_time",
              "weight_distance_time",
            ],
          },
        },
        transaction,
      });

      // Restricción: los músculos secundarios deben ser un array.
      await queryInterface.addConstraint("exercises", {
        fields: ["secondary_muscles"],
        type: "check",
        name: "exercises_secondary_muscles_check",
        where: Sequelize.literal(
          "jsonb_typeof(secondary_muscles) = 'array'"
        ),
        transaction,
      });

      // Restricción: el equipamiento debe ser un array.
      await queryInterface.addConstraint("exercises", {
        fields: ["equipment"],
        type: "check",
        name: "exercises_equipment_check",
        where: Sequelize.literal(
          "jsonb_typeof(equipment) = 'array'"
        ),
        transaction,
      });

      // Evitamos duplicar ejercicios del mismo proveedor.
      await queryInterface.addIndex(
        "exercises",
        ["source", "external_id"],
        {
          name: "exercises_source_external_id_unique_idx",
          unique: true,
          transaction,
        }
      );
    });
  },

  // DOWN: elimina la tabla y revierte la migración.
  async down(queryInterface) {
    await queryInterface.dropTable("exercises");
  },
};