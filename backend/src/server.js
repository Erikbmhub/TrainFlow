
// Cargamos las variables de entorno.
import "dotenv/config";

// Importamos la aplicación Express.
import app from "./app.js";

// Obtenemos el puerto de las variables de entorno.
const PORT = process.env.PORT || 3001;

// Arrancamos el servidor.
app.listen(PORT, () => {
  console.log(`Servidor TrainFlow funcionando en http://localhost:${PORT}`);
});
