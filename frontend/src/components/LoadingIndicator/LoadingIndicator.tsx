import { Dumbbell } from "lucide-react";
import "./LoadingIndicator.css";

// Definimos las propiedades del indicador de carga.
interface LoadingIndicatorProps {
  message?: string;
  size?: "sm" | "md" | "lg";
  inline?: boolean;
}

// Componente reutilizable para indicar operaciones en curso.
const LoadingIndicator = ({
  message = "Cargando...",
  size = "md",
  inline = false,
}: LoadingIndicatorProps) => {
  return (
    <span
      className={`loading-indicator loading-indicator--${size}${
        inline ? " loading-indicator--inline" : ""
      }`}
      role="status"
    >
      {/* Animación deportiva decorativa. */}
      <span className="loading-indicator__animation" aria-hidden="true">
        <span className="loading-indicator__ring" />

        <Dumbbell className="loading-indicator__icon" strokeWidth={2} />
      </span>

      {/* Mensaje asociado a la operación en curso. */}
      <span className="loading-indicator__message">{message}</span>
    </span>
  );
};

export default LoadingIndicator;
