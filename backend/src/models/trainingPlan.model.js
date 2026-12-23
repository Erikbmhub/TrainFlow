// Importamos los tipos de datos de Sequelize.
import { DataTypes } from "sequelize";

// Importamos nuestra conexión a PostgreSQL.
import { sequelize } from "../config/database.js";

// Definimos el modelo TrainingPlan.
const TrainingPlan = sequelize.define(
  "TrainingPlan",
  {
    // Identificador único universal del plan (UUID v4).
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4,
    },

    // Usuario propietario del plan de entrenamiento.
    user_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: "users",
        key: "id",
      },
      onUpdate: "CASCADE",
      onDelete: "RESTRICT",
    },
    // Nombre del plan de entrenamiento.
    name: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },

    // Sexo seleccionado por el usuario.
    gender: {
      type: DataTypes.STRING(20),
      allowNull: false,
      validate: {
        isIn: [["male", "female"]],
      },
    },

    // Objetivo deportivo seleccionado.
    goal: {
      type: DataTypes.STRING(30),
      allowNull: false,
      validate: {
        isIn: [["strength", "hybrid"]],
      },
    },

    // Duración de cada sesión en minutos.
    session_minutes: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        isIn: [[60, 90]],
      },
    },

    // Número de días de entrenamiento por ciclo.
    level: { type: DataTypes.STRING(16), allowNull: true, validate: { isIn: [["beginner", "intermediate", "expert"]] } },
    days_per_cycle: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        isIn: [[3, 4, 5, 6]],
      },
    },

    // Estado actual del plan de entrenamiento.
    status: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: "active",
      validate: {
        isIn: [["active", "paused", "completed", "abandoned"]],
      },
    },
  },
  {
    // Nombre exacto de la tabla en PostgreSQL.
    tableName: "training_plans",

    // Activamos la gestión automática de fechas.
    timestamps: true,

    // Personalizamos los nombres de las fechas.
    createdAt: "created_at",
    updatedAt: "updated_at",
  },
);

// Exportamos el modelo.
export default TrainingPlan;
