"use strict";

const databaseUrl = process.env.PRODUCTION_DATABASE_URL;

if (!databaseUrl) {
  throw new Error("PRODUCTION_DATABASE_URL no está definida.");
}

const url = new URL(databaseUrl);

const productionHost =
  "ep-curly-forest-bg0psz3n.c-9.eu-central-1.aws.neon.tech";

if (
  url.protocol !== "postgresql:" ||
  url.hostname !== productionHost ||
  url.pathname !== "/trainflow"
) {
  throw new Error("Operación bloqueada: destino de producción incorrecto.");
}

module.exports = {
  production: {
    use_env_variable: "PRODUCTION_DATABASE_URL",
    dialect: "postgres",
    logging: false,
    dialectOptions: {
      ssl: {
        require: true,
        rejectUnauthorized: true,
      },
    },
  },
};
