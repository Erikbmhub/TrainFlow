// Importamos los tipos de datos de Sequelize.
import { DataTypes } from "sequelize";

// Importamos nuestra conexión a PostgreSQL.
import { sequelize } from "../config/database.js";

// Definimos el modelo Workout.
const Workout = sequelize.define(
  "Workout",
  {
    // Identificador único universal del entrenamiento (UUID v4).
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4,
      allowNull: false,
    },

    // Identificador UUID del plan asociado.
    plan_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: "training_plans",
        key: "id",
      },
    },

    // Nombre del entrenamiento.
    name: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },

    // Descripción y objetivo del entrenamiento.
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },

    // Posición del día dentro del ciclo.
    day_number: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        min: 1,
        max: 4,
      },
    },

    // Duración estimada en minutos.
    estimated_minutes: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        min: 1,
        max: 90,
      },
    },
  },
  {
    // Nombre exacto de la tabla en PostgreSQL.
    tableName: "workouts",

    // Gestión automática de fechas.
    timestamps: true,
    createdAt: "created_at",
    updatedAt: "updated_at",
  },
);

// Exportamos el modelo.
export default Workout;
