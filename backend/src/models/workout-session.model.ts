import { DataTypes, type Model, type InferAttributes, type InferCreationAttributes, type CreationOptional } from "sequelize";
import { sequelize } from "../config/database.js";

interface Session extends Model<InferAttributes<Session>, InferCreationAttributes<Session>> {
  id: CreationOptional<string>;
  user_id: string;
  session_uuid: string;
  workout_id: string;
  plan_id: string;
  cycle_number: number;
  status: CreationOptional<"active" | "finished" | "discarded">;
  advance_reason: CreationOptional<"none" | "finish">;
  version: CreationOptional<string>;
  started_at: CreationOptional<Date>;
  finished_at: Date | null;
  discarded_at: Date | null;
}

const uuid = () => ({ type: DataTypes.UUID, allowNull: false });

export const WorkoutSession = sequelize.define<Session>("WorkoutSession", {
  id: { ...uuid(), primaryKey: true, defaultValue: DataTypes.UUIDV4 },
  user_id: uuid(),
  session_uuid: uuid(),
  workout_id: uuid(),
  plan_id: uuid(),
  cycle_number: { type: DataTypes.INTEGER, allowNull: false },
  version: { type: DataTypes.BIGINT, allowNull: false, defaultValue: "1" },
  status: { type: DataTypes.TEXT, allowNull: false, defaultValue: "active" },
  advance_reason: { type: DataTypes.TEXT, allowNull: false, defaultValue: "none" },
  started_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  finished_at: DataTypes.DATE,
  discarded_at: DataTypes.DATE,
}, { tableName: "workout_sessions", underscored: true });
