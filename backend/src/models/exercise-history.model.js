// ======================================================
// BLOQUE 1: IMPORTACIONES
// ======================================================

// Importamos los tipos de datos de Sequelize.
import { DataTypes } from "sequelize";

// Importamos la conexión a PostgreSQL.
import { sequelize } from "../config/database.js";

// ======================================================
// BLOQUE 2: DEFINICIÓN DEL MODELO
// ======================================================

const ExerciseHistory = sequelize.define(
  "ExerciseHistory",
  {
    // Identificador único del registro.
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4,
    },

    // Identificador del ejercicio asignado.
    workout_exercise_id: {
      type: DataTypes.UUID,
      allowNull: false,
    },

    // Identificador de la ejecución de la sesión.
    workout_id: { type: DataTypes.UUID, allowNull: false },
    workout_session_id: {
      type: DataTypes.UUID,
      allowNull: false,
    },

    // Número de serie realizada.
    set_number: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },

    // Peso utilizado en kilogramos.
    weight_kg: {
      type: DataTypes.DECIMAL(6, 2),
      allowNull: true,
    },

    // Repeticiones realizadas.
    reps: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },

    // Duración del ejercicio en segundos.
    duration_seconds: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },

    // Distancia recorrida en metros.
    distance_meters: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },

    // Esfuerzo percibido por el usuario.
    rpe: {
      type: DataTypes.DECIMAL(3, 1),
      allowNull: false,
    },

    // Fecha de realización del ejercicio.
    performed_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },

  // ======================================================
  // BLOQUE 3: CONFIGURACIÓN DEL MODELO
  // ======================================================

  {
    tableName: "exercise_history",
    timestamps: true,
    createdAt: "created_at",
    updatedAt: "updated_at",
  }
);

// ======================================================
// BLOQUE 4: EXPORTACIÓN
// ======================================================

// Exportamos el modelo.
export default ExerciseHistory;