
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
  try {
    // Comprobamos la conexión con PostgreSQL.
    await sequelize.authenticate();

    console.log("Conexión a PostgreSQL establecida correctamente");
  } catch (error) {
    // Mostramos el error de conexión.
    console.error("Error al conectar con PostgreSQL:", error.message);

    // Detenemos el proceso si no podemos conectar.
    process.exit(1);
  }
};

// Exportamos la instancia y la función de conexión.
export { sequelize, connectDB };
