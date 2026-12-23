import { DataTypes } from "sequelize";
import { sequelize } from "../config/database.js";

const UserSession = sequelize.define(
  "UserSession",
  {
    id: { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4, allowNull: false },
    user_id: { type: DataTypes.UUID, allowNull: false },
    family_id: { type: DataTypes.UUID, allowNull: false },
    token_hash: { type: DataTypes.STRING(64), allowNull: false, unique: true },
    csrf_bound: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    expires_at: { type: DataTypes.DATE, allowNull: false },
    revoked_at: { type: DataTypes.DATE, allowNull: true, defaultValue: null },
    revocation_reason: {
      type: DataTypes.STRING(16), allowNull: true,
      validate: { isIn: [["rotated", "logout", "historical"]] },
    },
    user_agent: { type: DataTypes.STRING(512), allowNull: true },
    ip_address: { type: DataTypes.STRING(64), allowNull: true },
  },
  {
    tableName: "user_sessions", timestamps: true, createdAt: "created_at", updatedAt: "updated_at",
    indexes: [
      { name: "user_sessions_family_id_idx", fields: ["family_id"] },
      {
        name: "user_sessions_one_open_per_family", fields: ["family_id"],
        unique: true, where: { revoked_at: null },
      },
    ],
  },
);

export default UserSession;
