import { DataTypes, type Model, type InferAttributes, type InferCreationAttributes, type CreationOptional } from "sequelize";
import { sequelize } from "../config/database.js";

interface Note extends Model<InferAttributes<Note>, InferCreationAttributes<Note>> {
  id: CreationOptional<string>;
  workout_session_id: string;
  workout_id: string;
  workout_exercise_id: string;
  comment: string;
}

const uuid = () => ({ type: DataTypes.UUID, allowNull: false });
export const ExerciseSessionNote = sequelize.define<Note>("ExerciseSessionNote", {
  id: { ...uuid(), primaryKey: true, defaultValue: DataTypes.UUIDV4 },
  workout_session_id: uuid(),
  workout_id: uuid(),
  workout_exercise_id: uuid(),
  comment: { type: DataTypes.STRING(1000), allowNull: false },
}, { tableName: "exercise_session_notes", underscored: true, timestamps: true });
