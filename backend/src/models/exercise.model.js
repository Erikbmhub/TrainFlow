// Importamos los tipos de datos de Sequelize.
import { DataTypes } from "sequelize";

// Importamos la conexión a PostgreSQL.
import { sequelize } from "../config/database.js";

// Definimos el modelo Exercise.
const Exercise = sequelize.define(
  "Exercise",
  {
    // Identificador único universal del ejercicio (UUID v4).
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4,
    },

    // Nombre del ejercicio en español.
    name: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },

    // Descripción general del ejercicio.
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },

    // Instrucciones de ejecución.
    instructions: {
      type: DataTypes.TEXT,
      allowNull: false,
    },

    // Categoría deportiva del ejercicio.
    category: {
      type: DataTypes.STRING(50),
      allowNull: false,
      validate: {
        isIn: [
          ["strength", "cardio", "power", "agility", "mobility", "flexibility"],
        ],
      },
    },

    // Grupo muscular principal.
    primary_muscle: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },

    // Grupos musculares secundarios.
    secondary_muscles: {
      type: DataTypes.JSONB,
      allowNull: true,
    },

    // Material necesario para el ejercicio.
    equipment: {
      type: DataTypes.JSONB,
      allowNull: true,
    },

    // Nivel de dificultad del ejercicio.
    difficulty: {
      type: DataTypes.STRING(20),
      allowNull: true,
      validate: {
        isIn: [["beginner", "intermediate", "advanced"]],
      },
    },

    // Tipo o patrón de movimiento.
    movement_type: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },

    // Tipo de registro deportivo.
    tracking_type: {
      type: DataTypes.STRING(30),
      allowNull: false,
      validate: {
        isIn: [
          [
            "weight_reps",
            "reps",
            "time",
            "distance",
            "distance_time",
            "weight_distance",
            "weight_time",
            "weight_distance_time",
          ],
        ],
      },
    },

    // URL de la imagen del ejercicio.
    image_url: {
      type: DataTypes.TEXT,
      allowNull: true,
    },

    // URL del vídeo o animación.
    video_url: {
      type: DataTypes.TEXT,
      allowNull: true,
    },

    // Fuente original de los datos.
    source: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },

    // Identificador del ejercicio en la API original.
    legacy: { type: DataTypes.BOOLEAN, defaultValue: false },
    automatic: { type: DataTypes.BOOLEAN, defaultValue: false },
    external_id: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
  },
  {
    // Nombre exacto de la tabla en PostgreSQL.
    tableName: "exercises",

    // Gestión automática de fechas.
    timestamps: true,
    createdAt: "created_at",
    updatedAt: "updated_at",
  },
);

// Exportamos el modelo.
export default Exercise;
