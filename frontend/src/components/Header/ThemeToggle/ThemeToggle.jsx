import { Sun, Moon } from "lucide-react";
import "./ThemeToggle.css";

// Componente encargado de cambiar el tema visual.
const ThemeToggle = ({ theme, toggleTheme }) => {
  // Comprobamos si el tema oscuro está activo.
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={toggleTheme}
      aria-label="Modo oscuro"
      aria-pressed={isDark}
      title={isDark ? "Activar modo claro" : "Activar modo oscuro"}
    >
      {/* Mostramos el icono del tema alternativo. */}
      {isDark ? (
        <Sun
          className="theme-toggle__icon"
          aria-hidden="true"
        />
      ) : (
        <Moon
          className="theme-toggle__icon"
          aria-hidden="true"
        />
      )}
    </button>
  );
};

export default ThemeToggle;