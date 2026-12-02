// Cargamos las variables de entorno.
require("dotenv").config();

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