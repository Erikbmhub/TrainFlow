import { Routes, Route } from "react-router-dom";
import Home from "./Home";
import Plan from "./Plan";
import Workout from "./Workout";
import History from "./History";
import NotFound from "./NotFound";
import "./Main.css";

// Componente encargado de gestionar las páginas de TrainFlow.
const Main = () => {
  return (
    <main className="main">
      <div className="main__container">
        {/* Configuramos las rutas de la aplicación. */}
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/plan" element={<Plan />} />
          <Route path="/workouts/:id" element={<Workout />} />
          <Route path="/history" element={<History />} />

          {/* Gestionamos las rutas inexistentes. */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </div>
    </main>
  );
};

export default Main;