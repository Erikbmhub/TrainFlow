// Cargamos las variables de entorno.
require("dotenv").config();

// ========================================
// 1. VALIDACIÓN DEL ENTORNO
// ========================================

// Recuperamos la cadena de conexión.
const databaseUrl = process.env.DATABASE_URL;

// Comprobamos que la variable existe.
if (!databaseUrl) {
  throw new Error("La variable DATABASE_URL no está definida.");
}

// Obtenemos el servidor de la base de datos.
const databaseHost = new URL(databaseUrl).hostname;

// Servidor autorizado para desarrollo.
const developmentHost =
  "ep-noisy-butterfly-bgapsdet.c-9.eu-central-1.aws.neon.tech";

// Impedimos utilizar otra base de datos desde esta configuración.
if (databaseHost !== developmentHost) {
  throw new Error(
    "Operación bloqueada: la conexión no corresponde a development."
  );
}

// ========================================
// 2. CONFIGURACIÓN DE SEQUELIZE CLI
// ========================================

// Configuramos la conexión para Sequelize CLI.
module.exports = {
  development: {
    use_env_variable: "DATABASE_URL",
    dialect: "postgres",
    logging: false,

    // Activamos la conexión segura SSL.
    ssl: true,

    // Configuramos la seguridad de PostgreSQL.
    dialectOptions: {
      ssl: {
        require: true,
        rejectUnauthorized: true,
      },
    },
  },
};