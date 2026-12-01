// Controlador para comprobar el estado de la API.
const getHealth = (req, res) => {
  // Devolvemos una respuesta JSON con código HTTP 200.
  res.status(200).json({
    status: "ok",
    message: "API TrainFlow funcionando correctamente",
  });
};

// Exportamos el controlador.
export { getHealth };