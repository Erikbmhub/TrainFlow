import argon2 from "argon2";
import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import { Op, fn, col, where, literal, Transaction } from "sequelize";
import { SessionFamily, User, UserSession } from "../models/associations.js";
import { sequelize } from "../config/database.js";
import { ACCESS_TOKEN_TTL, accessTokenOptions, getJwtSecret } from "../config/jwt.ts";
import { createCsrfToken, hashCsrfToken, matchesFamilyCsrf } from "../utils/family-csrf.ts";

const AUTH_COOKIE_NAME = "trainflow_access";
const REFRESH_COOKIE_NAME = "trainflow_refresh";
const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const hashPassword = (password) =>
  argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: 19 * 1024,
    timeCost: 2,
    parallelism: 1,
  });

const verifyPassword = (hash, password) => argon2.verify(hash, password);

const sessionUserFields = [
  "id", "username", "role", "subscription_type", "email", "profile_image_url",
  "is_active", "email_verified", "created_at", "updated_at",
];

const publicUser = (user) => {
  const values = user.toJSON();
  return Object.fromEntries(
    sessionUserFields.filter((field) => Object.hasOwn(values, field)).map((field) => [field, values[field]]),
  );
};

// Generamos un token de acceso vinculado a una sesión.
const createAccessToken = (user, sessionId) =>
  jwt.sign(
    {
      sub: user.id,
      sid: sessionId,
      username: user.username,
      role: user.role,
    },
    getJwtSecret(),
    { ...accessTokenOptions },
  );

const hashRefreshToken = (token) =>
  crypto.createHash("sha256").update(token).digest("hex");

const createSession = async (user, metadata = {}, transaction, familyId) => {
  if (!transaction || !familyId) {
    throw new TypeError("Crear una generación requiere transacción y familia.");
  }
  const refreshToken = crypto.randomBytes(32).toString("base64url");

  const session = await UserSession.create(
    {
      user_id: user.id,
      family_id: familyId,
      token_hash: hashRefreshToken(refreshToken),
      csrf_bound: true,
      expires_at: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
      user_agent: metadata.userAgent?.slice(0, 512) || null,
      ip_address: metadata.ipAddress?.slice(0, 64) || null,
    },
    { transaction },
  );

  return {
    sessionId: session.id,
    refreshToken,
  };
};

// Solo una autenticación inicial abre una familia; la rotación debe reutilizarla.
const issueInitialSession = async (user, metadata, transaction) => {
  const csrfToken = createCsrfToken();
  const family = await SessionFamily.create({
    user_id: user.id, csrf_token_hash: hashCsrfToken(csrfToken),
  }, { transaction });
  const session = await createSession(user, metadata, transaction, family.id);

  return {
    user: publicUser(user),
    accessToken: createAccessToken(user, session.sessionId),
    csrfToken,
    ...session,
  };
};

function invalidSession() {
  return Object.assign(new Error("Sesión no válida."), { code: "INVALID_SESSION" });
}

function invalidCsrf() {
  return Object.assign(new Error("Token CSRF no válido."), { code: "INVALID_CSRF" });
}

// La primera lectura solo localiza. La autorización usa filas releídas bajo bloqueo.
async function lockRefreshGeneration(tokenHash, transaction) {
  const ref = await UserSession.findOne({
    attributes: ["id", "family_id", "user_id"],
    where: { token_hash: tokenHash },
    transaction,
  });
  if (!ref) throw invalidSession();

  const family = await SessionFamily.findOne({
    where: { id: ref.family_id, user_id: ref.user_id },
    transaction,
    lock: transaction.LOCK.UPDATE,
  });
  if (!family || family.revoked_at !== null) throw invalidSession();

  const session = await UserSession.findOne({
    where: {
      id: ref.id, token_hash: tokenHash, family_id: family.id,
      user_id: family.user_id, revoked_at: null,
    },
    transaction,
    lock: transaction.LOCK.UPDATE,
  });
  if (!session) throw invalidSession();
  return { family, session };
}

const rotateSession = async (
  refreshToken,
  metadata = {},
  expectedUserId,
  presentedCsrf,
) => {
  const options = { isolationLevel: Transaction.ISOLATION_LEVELS.READ_COMMITTED };
  return sequelize.transaction(options, async (transaction) => {
    if (!refreshToken) throw invalidSession();
    const { family, session } = await lockRefreshGeneration(hashRefreshToken(refreshToken), transaction);
    const user = await User.findByPk(session.user_id, { transaction });
    if (!user?.is_active) throw invalidSession();

    // Comprobamos la identidad antes de modificar la sesión.
    if (
      expectedUserId !== undefined &&
      expectedUserId !== session.user_id
    ) {
      const error = new Error("La identidad de la sesión ha cambiado.");
      error.code = "SESSION_IDENTITY_CHANGED";
      throw error;
    }

    const familyBound = family.csrf_token_hash != null;
    if (typeof presentedCsrf !== "string" || !presentedCsrf ||
        (familyBound
          ? !session.csrf_bound || !matchesFamilyCsrf(family.csrf_token_hash, presentedCsrf)
          : session.csrf_bound)) {
      throw invalidCsrf();
    }

    // La sentencia se ejecuta tras ambos bloqueos. Igualdad significa caducidad.
    const [consumed] = await UserSession.update(
      { revoked_at: fn("clock_timestamp"), revocation_reason: "rotated" },
      {
        where: {
          id: session.id, revoked_at: null,
          expires_at: { [Op.gt]: fn("clock_timestamp") },
        },
        transaction,
      },
    );
    if (consumed !== 1) throw invalidSession();

    let csrfToken = presentedCsrf;
    if (!familyBound) {
      // Solo después de consumir la generación vigente bajo el bloqueo familiar.
      csrfToken = createCsrfToken();
      const [bound] = await SessionFamily.update({ csrf_token_hash: hashCsrfToken(csrfToken) }, {
        where: { id: family.id, user_id: session.user_id, csrf_token_hash: null },
        silent: true,
        transaction,
      });
      if (bound !== 1) throw new Error("No se pudo confirmar el vínculo CSRF familiar.");
    }

    const next = await createSession(user, metadata, transaction, session.family_id);

    return {
      user: publicUser(user),
      accessToken: createAccessToken(user, next.sessionId),
      csrfToken,
      ...next,
    };
  });
};

function assertLogoutIdentity(ownerId, expectedUserId) {
  if (expectedUserId !== undefined && expectedUserId !== ownerId) {
    const error = new Error("La identidad de la sesión ha cambiado.");
    error.code = "SESSION_IDENTITY_CHANGED";
    throw error;
  }
}

const revokeSession = async (refreshToken, expectedUserId, presentedCsrf) => {
  if (!refreshToken) return;

  const tokenHash = hashRefreshToken(refreshToken);
  const options = { isolationLevel: Transaction.ISOLATION_LEVELS.READ_COMMITTED };
  return sequelize.transaction(options, async (transaction) => {
    // D5: fijar la elegibilidad antes de esperar el bloqueo, sin filtrar al propietario.
    const ref = await UserSession.findOne({
      attributes: [
        "id", "family_id", "user_id", "csrf_bound",
        [literal('"expires_at" > statement_timestamp()'), "logout_eligible"],
      ],
      where: { token_hash: tokenHash },
      transaction,
    });
    if (!ref) return;
    assertLogoutIdentity(ref.user_id, expectedUserId);
    if (ref.get("logout_eligible") !== true) {
      // 204 no revoca una referencia caducada. Si estaba vinculada, tampoco
      // permite limpiar cookies con una prueba de familia incorrecta.
      if (ref.csrf_bound) {
        const family = await SessionFamily.findOne({
          attributes: ["csrf_token_hash"],
          where: { id: ref.family_id, user_id: ref.user_id },
          transaction,
        });
        if (!matchesFamilyCsrf(family?.csrf_token_hash, presentedCsrf)) throw invalidCsrf();
      }
      return;
    }

    const lock = transaction.LOCK.UPDATE;
    const family = await SessionFamily.findOne({
      where: { id: ref.family_id, user_id: ref.user_id },
      transaction,
      lock,
    });
    if (!family) return;

    const session = await UserSession.findOne({
      where: {
        id: ref.id, token_hash: tokenHash, family_id: family.id, user_id: family.user_id,
      },
      transaction,
      lock,
    });
    if (!session) return;
    assertLogoutIdentity(session.user_id, expectedUserId);
    // Una referencia histórica rotada conserva exclusivamente D5. Las
    // generaciones emitidas con vínculo nunca usan el guard legado por sí solo.
    const historicalLogout = !session.csrf_bound && session.revocation_reason === "rotated";
    if ((session.csrf_bound || (family.csrf_token_hash != null && !historicalLogout)) &&
        !matchesFamilyCsrf(family.csrf_token_hash, presentedCsrf)) {
      throw invalidCsrf();
    }
    if (family.revoked_at !== null) return;
    if (session.revoked_at !== null && session.revocation_reason !== "rotated") return;

    // Cada UPDATE usa un instante estable de PostgreSQL, sin invertir la cronología.
    // silent evita que Sequelize sustituya updated_at por la hora del proceso.
    const revokedAt = fn("GREATEST", fn("statement_timestamp"), col("created_at"), col("updated_at"));
    await UserSession.update(
      { revoked_at: revokedAt, updated_at: revokedAt, revocation_reason: "logout" },
      {
        where: { family_id: family.id, user_id: family.user_id, revoked_at: null },
        transaction,
        silent: true,
      },
    );
    const [closed] = await SessionFamily.update(
      { revoked_at: revokedAt, updated_at: revokedAt },
      {
        where: { id: family.id, user_id: family.user_id, revoked_at: null },
        transaction,
        silent: true,
      },
    );
    if (closed !== 1) throw new Error("No se pudo confirmar la revocación familiar.");
  });
};

const register = async ({ username, email, password }, metadata) => {
  const password_hash = await hashPassword(password);

  return sequelize.transaction(async (transaction) => {
    const user = await User.create(
      {
        username,
        email,
        password_hash,
        role: "user",
        subscription_type: "free",
      },
      { transaction },
    );

    return issueInitialSession(user, metadata, transaction);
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

  return sequelize.transaction((transaction) =>
    issueInitialSession(user, metadata, transaction),
  );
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
