// Importamos los tipos de datos de Sequelize.
import { DataTypes } from "sequelize";

// Importamos nuestra conexión a PostgreSQL.
import { sequelize } from "../config/database.js";

// Definimos el modelo WorkoutExercise.
const WorkoutExercise = sequelize.define(
  "WorkoutExercise",
  {
    // Identificador único universal (UUID v4).
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4,
    },

    // Identificador del entrenamiento asociado.
    workout_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: "workouts",
        key: "id",
      },
    },

    // Identificador del ejercicio del catálogo.
    exercise_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: "exercises",
        key: "id",
      },
    },

    // Posición del ejercicio dentro del entrenamiento.
    exercise_order: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        min: 1,
      },
    },

    // Bloque deportivo al que pertenece.
    block_type: {
      type: DataTypes.STRING(30),
      allowNull: false,
      validate: {
        isIn: [
          [
            "warmup",
            "power",
            "main",
            "accessory",
            "conditioning",
            "cooldown",
          ],
        ],
      },
    },

    // Número de series programadas.
    schedule: { type: DataTypes.JSONB, allowNull: true },
    sets: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        min: 1,
      },
    },

    // Número de repeticiones por serie.
    reps: {
      type: DataTypes.INTEGER,
      allowNull: true,
      validate: {
        min: 1,
      },
    },

    // Tiempo de descanso entre series.
    rest_seconds: {
      type: DataTypes.INTEGER,
      allowNull: true,
      validate: {
        min: 0,
      },
    },

    // Duración objetivo en segundos.
    duration_seconds: {
      type: DataTypes.INTEGER,
      allowNull: true,
      validate: {
        min: 1,
      },
    },

    // Distancia objetivo en metros.
    distance_meters: {
      type: DataTypes.INTEGER,
      allowNull: true,
      validate: {
        min: 1,
      },
    },

    // Nivel de esfuerzo percibido objetivo.
    target_rpe: {
      type: DataTypes.DECIMAL(3, 1),
      allowNull: true,
      validate: {
        min: 1,
        max: 10,
      },
    },

    // Indicaciones específicas del ejercicio.
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    // Nombre exacto de la tabla en PostgreSQL.
    tableName: "workout_exercises",

    // Gestión automática de fechas.
    timestamps: true,
    createdAt: "created_at",
    updatedAt: "updated_at",
  }
);

// Exportamos el modelo.
export default WorkoutExercise;