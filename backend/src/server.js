
// Cargamos las variables de entorno.
import "dotenv/config";

// Importamos la aplicación Express.
import app from "./app.js";

// Importamos la función de conexión a PostgreSQL.
import { connectDB } from "./config/database.js";

// Obtenemos el puerto de las variables de entorno.
const PORT = process.env.PORT || 3001;

// Función para iniciar el servidor.
const startServer = async () => {
  // Primero comprobamos la conexión a PostgreSQL.
  await connectDB();

  // Arrancamos el servidor si la conexión es correcta.
  app.listen(PORT, () => {
    console.log(`Servidor TrainFlow funcionando en http://localhost:${PORT}`);
  });
};

// Ejecutamos la función de arranque.
startServer();
