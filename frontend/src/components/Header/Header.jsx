import { useEffect, useState, useRef } from "react";
import { Link } from "react-router-dom";
import { UserRound, LogOut } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import LoadingIndicator from "../LoadingIndicator";
import { isAxiosError } from "axios";
import { SessionLockUnavailableError } from "../../services/session.errors";
import ThemeToggle from "./ThemeToggle";
import "./Header.css";

// Componente de cabecera de TrainFlow.
const Header = ({ theme, toggleTheme }) => {
  // Consultamos la identidad autenticada.
  const { user, isAuthenticated, logout } = useAuth();

  // Controlamos el cierre de sesión.
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState(null);

  const logoutPending = useRef(false);
  const mounted = useRef(false);

  // Un aviso remoto puede retirar la cabecera antes de terminar el logout.
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  const handleLogout = async () => {
    // aria-disabled conserva el foco. La guarda bloquea también el teclado.
    if (logoutPending.current) return;

    logoutPending.current = true;
    setLoggingOut(true);
    setLogoutError(null);

    try {
      await logout();
    } catch (error) {
      if (!mounted.current) return;
      if (error instanceof SessionLockUnavailableError) {
        setLogoutError("No se envió el cierre de sesión: no se pudo coordinar entre pestañas.");
      } else if (isAxiosError(error) && (!error.response || error.response.status >= 500)) {
        setLogoutError("No se ha podido cerrar la sesión con confirmación. No sabemos si el servidor la cerró.");
      } else {
        setLogoutError("No se ha podido cerrar la sesión. Inténtalo de nuevo.");
      }
    } finally {
      logoutPending.current = false;
      if (mounted.current) setLoggingOut(false);
    }
  };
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
          {isAuthenticated && user && (
            <div className="header__session">
              <div className="header__user">
                <UserRound aria-hidden="true" size={20} />

                <span className="header__username">
                  {user.username}
                </span>
              </div>

              <button
                type="button"
                className="header__logout"
                onClick={handleLogout}
                aria-disabled={loggingOut}
                aria-label={loggingOut ? "Cerrando sesión..." : "Cerrar sesión"}
                aria-describedby={logoutError ? "logout-error" : undefined}
                aria-busy={loggingOut}
              >
                {loggingOut ? (
                  <LoadingIndicator inline size="sm" message="Cerrando sesión..." />
                ) : (
                  <>
                    <LogOut aria-hidden="true" size={18} />
                    <span>Cerrar sesión</span>
                  </>
                )}
              </button>
            </div>
          )}
          <ThemeToggle
            theme={theme}
            toggleTheme={toggleTheme}
          />
        </div>
      </div>
      {isAuthenticated && logoutError && (
        <p id="logout-error" className="header__session-error" role="alert">
          {logoutError}
        </p>
      )}
    </header>
  );
};

export default Header;
