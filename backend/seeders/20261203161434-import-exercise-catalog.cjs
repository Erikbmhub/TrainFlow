"use strict";

// Importamos los módulos nativos de Node.js.
const fs = require("node:fs");
const path = require("node:path");

// Definimos la ruta del catálogo normalizado.
const catalogPath = path.resolve(
  __dirname,
  "../src/data/catalog/exercises.json",
);

// Definimos las longitudes máximas permitidas por PostgreSQL.
const fieldLimits = {
  name: 150,
  category: 50,
  primary_muscle: 50,
  difficulty: 20,
  movement_type: 50,
  tracking_type: 30,
  source: 50,
  external_id: 100,
};

// Validamos las longitudes de los campos de texto.
const validateFieldLengths = (exercises) => {
  for (const exercise of exercises) {
    for (const [field, maxLength] of Object.entries(fieldLimits)) {
      const value = exercise[field];

      if (typeof value === "string" && value.length > maxLength) {
        throw new Error(
          `El ejercicio "${exercise.name}" supera la longitud permitida en ${field}.`,
        );
      }
    }
  }
};

module.exports = {
  // UP: sincroniza el catálogo de ejercicios.
  async up(queryInterface) {
    try {
      // Leemos el catálogo normalizado.
      const content = fs.readFileSync(catalogPath, "utf8");

      // Convertimos el contenido JSON en un array de objetos.
      const exercises = JSON.parse(content);

      // Comprobamos que el catálogo contiene ejercicios.
      if (!Array.isArray(exercises) || exercises.length === 0) {
        throw new Error("El catálogo está vacío o no es válido.");
      }

      // Validamos las longitudes máximas.
      validateFieldLengths(exercises);
      if (exercises.some(row => typeof row.legacy !== "boolean" || typeof row.automatic !== "boolean"
          || !row.external_id || !row.source || !row.instructions?.trim()))
        throw new Error("Regenera el catálogo maestro antes de importar.");

      console.log("Validación correcta: longitudes de los campos.");

      // Importamos los ejercicios dentro de una transacción.
      await queryInterface.sequelize.transaction(async (transaction) => {
        try {
          // Insertamos nuevos ejercicios y actualizamos los existentes.
          await queryInterface.sequelize.query(
            `
            INSERT INTO exercises (
              name,
              description,
              instructions,
              category,
              primary_muscle,
              secondary_muscles,
              equipment,
              difficulty,
              movement_type,
              tracking_type,
              image_url,
              video_url,
              source,
              external_id, legacy, automatic
            )
            SELECT *
            FROM jsonb_to_recordset(CAST($1 AS jsonb)) AS exercise (
              name TEXT,
              description TEXT,
              instructions TEXT,
              category TEXT,
              primary_muscle TEXT,
              secondary_muscles JSONB,
              equipment JSONB,
              difficulty TEXT,
              movement_type TEXT,
              tracking_type TEXT,
              image_url TEXT,
              video_url TEXT,
              source TEXT,
              external_id TEXT, legacy BOOLEAN, automatic BOOLEAN
            )
            ON CONFLICT (source, external_id) DO UPDATE SET
  legacy = EXCLUDED.legacy, automatic = EXCLUDED.automatic,
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  instructions = EXCLUDED.instructions,
  category = EXCLUDED.category,
  primary_muscle = EXCLUDED.primary_muscle,
  secondary_muscles = EXCLUDED.secondary_muscles,
  equipment = EXCLUDED.equipment,
  difficulty = EXCLUDED.difficulty,
  movement_type = EXCLUDED.movement_type,
  tracking_type = EXCLUDED.tracking_type,
  image_url = COALESCE(EXCLUDED.image_url, exercises.image_url),
  video_url = COALESCE(EXCLUDED.video_url, exercises.video_url);
            `,
            {
              bind: [JSON.stringify(exercises)],
              transaction,
            },
          );
        } catch (error) {
          throw error;
        }
      });

      // Confirmamos que la transacción ha finalizado correctamente.
      console.log("Importación del catálogo finalizada correctamente.");
      console.log("Total de ejercicios procesados:", exercises.length);
    } catch (error) {
      // Mostramos el error y notificamos el fallo a Sequelize CLI.
      console.error("Error al importar el catálogo:", error.message);
      throw error;
    }
  },

  // DOWN: bloqueamos la eliminación automática del catálogo.
  async down() {
    try {
      throw new Error(
        "La eliminación automática del catálogo está deshabilitada.",
      );
    } catch (error) {
      throw error;
    }
  },
};
