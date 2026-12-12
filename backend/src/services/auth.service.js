import argon2 from "argon2";
import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import { Op, fn, col, where } from "sequelize";
import { User, UserSession } from "../models/associations.js";
import { sequelize } from "../config/database.js";

const AUTH_COOKIE_NAME = "trainflow_access";
const REFRESH_COOKIE_NAME = "trainflow_refresh";
const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const ACCESS_TOKEN_TTL = "15m";

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error("JWT_SECRET no está configurado correctamente.");
  }

  return secret;
};

const hashPassword = (password) =>
  argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: 19 * 1024,
    timeCost: 2,
    parallelism: 1,
  });

const verifyPassword = (hash, password) => argon2.verify(hash, password);

const publicUser = (user) => {
  const values = user.toJSON();
  delete values.password_hash;
  delete values.google_id;
  return values;
};

const createAccessToken = (user) =>
  jwt.sign(
    {
      sub: user.id,
      username: user.username,
      role: user.role,
    },
    getJwtSecret(),
    {
      algorithm: "HS256",
      expiresIn: ACCESS_TOKEN_TTL,
      issuer: "trainflow-api",
      audience: "trainflow-web",
    },
  );

const hashRefreshToken = (token) =>
  crypto.createHash("sha256").update(token).digest("hex");

const createSession = async (user, metadata = {}, transaction) => {
  const refreshToken = crypto.randomBytes(32).toString("base64url");
  const csrfToken = crypto.randomBytes(32).toString("base64url");
  await UserSession.create(
    {
      user_id: user.id,
      token_hash: hashRefreshToken(refreshToken),
      expires_at: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
      user_agent: metadata.userAgent?.slice(0, 512) || null,
      ip_address: metadata.ipAddress?.slice(0, 64) || null,
    },
    { transaction },
  );
  return { refreshToken, csrfToken };
};

const rotateSession = async (refreshToken, metadata = {}) => {
  const session = await UserSession.findOne({
    where: {
      token_hash: hashRefreshToken(refreshToken || ""),
      revoked_at: null,
      expires_at: { [Op.gt]: new Date() },
    },
    include: [{ model: User, as: "user" }],
  });
  if (!session || !session.user?.is_active) {
    const error = new Error("Sesión no válida.");
    error.code = "INVALID_SESSION";
    throw error;
  }
  await session.update({ revoked_at: new Date() });
  const next = await createSession(session.user, metadata);
  return {
    user: publicUser(session.user),
    accessToken: createAccessToken(session.user),
    ...next,
  };
};

const revokeSession = async (refreshToken) => {
  if (!refreshToken) return;
  await UserSession.update(
    { revoked_at: new Date() },
    { where: { token_hash: hashRefreshToken(refreshToken), revoked_at: null } },
  );
};

const register = async ({ username, email, password }, metadata) => {
  const password_hash = await hashPassword(password);

  return sequelize.transaction(async (transaction) => {
    const user = await User.create(
      { username, email, password_hash },
      { transaction },
    );

    const accessToken = createAccessToken(user);

    const session = await createSession(user, metadata, transaction);

    return {
      user: publicUser(user),
      accessToken,
      ...session,
    };
  });
};

const login = async ({ identifier, password }, metadata) => {
  const normalizedIdentifier = identifier.trim().toLowerCase();

  const userCondition = normalizedIdentifier.includes("@")
    ? { email: normalizedIdentifier }
    : where(fn("LOWER", col("username")), normalizedIdentifier);

  const user = await User.scope("withPassword").findOne({
    where: userCondition,
  });

  const validCredentials =
    user && user.is_active && user.password_hash
      ? await verifyPassword(user.password_hash, password)
      : false;

  if (!validCredentials) {
    const error = new Error("Credenciales no válidas.");
    error.code = "INVALID_CREDENTIALS";
    throw error;
  }

  return {
    user: publicUser(user),
    accessToken: createAccessToken(user),
    ...(await createSession(user, metadata)),
  };
};

export {
  AUTH_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
  REFRESH_TOKEN_TTL_MS,
  ACCESS_TOKEN_TTL,
  getJwtSecret,
  createAccessToken,
  hashPassword,
  login,
  revokeSession,
  rotateSession,
  publicUser,
  register,
  verifyPassword,
};