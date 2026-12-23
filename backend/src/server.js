
// Cargamos las variables de entorno.
import "dotenv/config";

// Importamos la aplicación Express.
import app from "./app.js";

// Importamos la función de conexión a PostgreSQL.
import { connectDB } from "./config/database.js";

// Importamos la validación del secreto JWT.
import { getJwtSecret } from "./config/jwt.ts";

// Obtenemos el puerto de las variables de entorno.
const PORT = process.env.PORT || 3001;

// Función para iniciar el servidor.
const startServer = async () => {
  try {
    // Validamos la configuración de autenticación.
    getJwtSecret();
    console.log("Configuración JWT validada correctamente");

    // Comprobamos la conexión a PostgreSQL.
    try {
      await connectDB();
    } catch (error) {
      console.error("Error al conectar con PostgreSQL:", error.message);
      return process.exit(1);
    }
    console.log("Conexión a PostgreSQL establecida correctamente");

    // Arrancamos el servidor.
    app.listen(PORT, () => {
      console.log(
        `Servidor TrainFlow funcionando en http://localhost:${PORT}`
      );
    });
  } catch (error) {
    console.error("Error al iniciar el servidor:", error.message);
    process.exit(1);
  }
};

// Ejecutamos la función de arranque.
await startServer();
