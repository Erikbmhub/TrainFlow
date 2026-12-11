import argon2 from "argon2";
import jwt from "jsonwebtoken";
import { User } from "../models/associations.js";

const AUTH_COOKIE_NAME = "trainflow_access";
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

const register = async ({ username, email, password }) => {
  const password_hash = await hashPassword(password);
  const user = await User.create({ username, email, password_hash });

  return { user: publicUser(user), accessToken: createAccessToken(user) };
};

const login = async ({ email, password }) => {
  const user = await User.scope("withPassword").findOne({
    where: { email: email.trim().toLowerCase() },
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

  return { user: publicUser(user), accessToken: createAccessToken(user) };
};

export {
  AUTH_COOKIE_NAME,
  ACCESS_TOKEN_TTL,
  createAccessToken,
  hashPassword,
  login,
  publicUser,
  register,
  verifyPassword,
};
