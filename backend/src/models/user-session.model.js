import { DataTypes } from "sequelize";
import { sequelize } from "../config/database.js";

const UserSession = sequelize.define(
  "UserSession",
  {
    id: { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4, allowNull: false },
    user_id: { type: DataTypes.UUID, allowNull: false },
    token_hash: { type: DataTypes.STRING(64), allowNull: false, unique: true },
    expires_at: { type: DataTypes.DATE, allowNull: false },
    revoked_at: { type: DataTypes.DATE, allowNull: true, defaultValue: null },
    user_agent: { type: DataTypes.STRING(512), allowNull: true },
    ip_address: { type: DataTypes.STRING(64), allowNull: true },
  },
  { tableName: "user_sessions", timestamps: true, createdAt: "created_at", updatedAt: "updated_at" },
);

export default UserSession;
