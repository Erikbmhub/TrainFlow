import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import Home from "./Home";
import Plan from "./Plan";
import Workout from "./Workout";
import History from "./History";
import NotFound from "./NotFound";
import Register from "./Register";
import Login from "./Login";
import SportPreview from "./SportPreview/SportPreview";
import { sportPreviewLocalEnabled, sportPreviewPath } from "../../utils/sportPreviewLocal";
import "./Main.css";

// Componente encargado de gestionar las páginas de TrainFlow.
const Main = () => {
  const { isAuthenticated } = useAuth();
  return (
    <main className="main">
      <div className="main__container">
        {/* Configuramos las rutas de la aplicación. */}
        <Routes>
          <Route path="/" element={isAuthenticated ? <Home /> : <Navigate to="/login" replace />} />
          <Route path="/plan" element={isAuthenticated ? <Plan /> : <Navigate to="/login" replace />} />
          <Route path="/workouts/:id" element={isAuthenticated ? <Workout /> : <Navigate to="/login" replace />} />
          <Route path="/history" element={isAuthenticated ? <History /> : <Navigate to="/login" replace />} />
          {sportPreviewLocalEnabled && (
            <Route path={sportPreviewPath} element={isAuthenticated ? <SportPreview /> : <Navigate to="/login" replace />} />
          )}

          {/* Rutas de autenticación. */}
          <Route path="/register" element={isAuthenticated ? <Navigate to="/" replace /> : <Register />} />
          <Route path="/login" element={isAuthenticated ? <Navigate to="/" replace /> : <Login />} />

          {/* Gestionamos las rutas inexistentes. */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </div>
    </main>
  );
};

export default Main;
