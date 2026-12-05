import { NavLink } from "react-router-dom";
import { House, Dumbbell, History } from "lucide-react";
import "./Footer.css";

// Componente de navegación inferior de TrainFlow.
const Footer = () => {
  return (
    <footer className="footer">
      <nav
        className="footer__navigation"
        aria-label="Navegación principal"
      >
        {/* Enlace a la página de inicio. */}
        <NavLink
          to="/"
          end
          className="footer__link"
        >
          <House
            className="footer__icon"
            aria-hidden="true"
          />
          <span className="footer__label">Inicio</span>
        </NavLink>

        {/* Enlace al plan de entrenamiento. */}
        <NavLink
          to="/plan"
          className="footer__link"
        >
          <Dumbbell
            className="footer__icon"
            aria-hidden="true"
          />
          <span className="footer__label">Mi plan</span>
        </NavLink>

        {/* Enlace al historial deportivo. */}
        <NavLink
          to="/history"
          className="footer__link"
        >
          <History
            className="footer__icon"
            aria-hidden="true"
          />
          <span className="footer__label">Historial</span>
        </NavLink>
      </nav>
    </footer>
  );
};

export default Footer;