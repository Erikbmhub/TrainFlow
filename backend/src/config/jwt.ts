export const ACCESS_TOKEN_TTL = "15m";

export const accessTokenOptions = Object.freeze({
  algorithm: "HS256",
  expiresIn: ACCESS_TOKEN_TTL,
  issuer: "trainflow-api",
  audience: "trainflow-web",
} as const);

export const getJwtSecret = (): string => {
  const secret = process.env.JWT_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error("JWT_SECRET no está configurado correctamente.");
  }

  return secret;
};
