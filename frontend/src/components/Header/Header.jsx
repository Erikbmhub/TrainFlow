import { Link } from "react-router-dom";
import ThemeToggle from "./ThemeToggle";
import "./Header.css";

// Componente de cabecera de TrainFlow.
const Header = ({ theme, toggleTheme }) => {
  return (
    <header className="header">
      <div className="header__container">
        {/* Identidad visual y enlace al inicio. */}
        <Link to="/" className="header__brand">

          {/* Logotipo vectorial de TrainFlow. */}
          <svg
            className="header__logo"
            viewBox="0 0 64 64"
            aria-hidden="true"
          >
            <path
              className="header__logo-primary"
              d="M3 19 H31 L45 5 H61 L37 33 H3 Z"
            />

            <path
              className="header__logo-secondary"
              d="M3 39 H30 L42 25 H59 L37 53 H3 Z"
            />
          </svg>

          {/* Nombre y eslogan de la aplicación. */}
          <div className="header__identity">
            <h1 className="header__title">
              Train<span className="header__title-accent">Flow</span>
            </h1>

            <span className="header__tagline">
              Your training. Your progress.
            </span>
          </div>
        </Link>

        {/* Selector del tema visual. */}
        <div className="header__actions">
          <ThemeToggle
            theme={theme}
            toggleTheme={toggleTheme}
          />
        </div>
      </div>
    </header>
  );
};

export default Header;