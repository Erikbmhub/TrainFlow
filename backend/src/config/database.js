
// Cargamos las variables de entorno.
import "dotenv/config";

// Importamos Sequelize.
import { Sequelize } from "sequelize";

// Creamos la instancia de conexión a PostgreSQL.
const sequelize = new Sequelize(process.env.DATABASE_URL, {
  dialect: "postgres",
  logging: false,
});

// Función para comprobar la conexión a la base de datos.
const connectDB = async () => {
  await sequelize.authenticate();
};

// Exportamos la instancia y la función de conexión.
export { sequelize, connectDB };
