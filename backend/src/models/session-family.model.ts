import { DataTypes, type Model, type InferAttributes, type InferCreationAttributes, type CreationOptional } from "sequelize";
import { sequelize } from "../config/database.js";

interface Family extends Model<InferAttributes<Family>, InferCreationAttributes<Family>> {
  id: CreationOptional<string>;
  user_id: string;
  csrf_token_hash: CreationOptional<string | null>;
  revoked_at: Date | null;
  created_at: CreationOptional<Date>;
  updated_at: CreationOptional<Date>;
}

export const SessionFamily = sequelize.define<Family>("SessionFamily", {
  id: { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4, allowNull: false },
  user_id: { type: DataTypes.UUID, allowNull: false },
  csrf_token_hash: { type: DataTypes.STRING(64), allowNull: true, defaultValue: null },
  revoked_at: { type: DataTypes.DATE, allowNull: true, defaultValue: null },
  created_at: { type: DataTypes.DATE, allowNull: false },
  updated_at: { type: DataTypes.DATE, allowNull: false },
}, {
  tableName: "session_families",
  timestamps: true,
  createdAt: "created_at",
  updatedAt: "updated_at",
  indexes: [
    { name: "session_families_id_user_key", unique: true, fields: ["id", "user_id"] },
    { name: "session_families_user_id_idx", fields: ["user_id"] },
  ],
});
