import { Link } from "react-router-dom";
import "./NotFound.css";

// Página de error para rutas inexistentes.
const NotFound = () => {
  return (
    <section className="not-found">
      <h2 className="not-found__code">404</h2>

      <h3 className="not-found__title">
        Página no encontrada
      </h3>

      <p className="not-found__description">
        La página que buscas no existe.
      </p>

      {/* Enlace para regresar al inicio. */}
      <Link to="/" className="not-found__link">
        Volver al inicio
      </Link>
    </section>
  );
};

export default NotFound;