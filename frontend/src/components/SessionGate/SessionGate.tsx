import type { ReactNode } from "react";
import { AlertCircle } from "lucide-react";

import { useAuth } from "../../hooks/useAuth";
import LoadingIndicator from "../LoadingIndicator";

import "./SessionGate.css";

// Definimos las propiedades del componente.
interface SessionGateProps {
  children: ReactNode;
}

// Controlamos el acceso visual durante la comprobación
// y recuperación de la sesión.
const SessionGate = ({ children }: SessionGateProps) => {
  const { status, restoreSession } = useAuth();

  // Mostramos el indicador deportivo mientras
  // comprobamos la sesión.
  if (status === "loading") {
    return (
      <div className="session-gate">
        <LoadingIndicator message="Comprobando sesión..." size="lg" />
      </div>
    );
  }

  // Permitimos recuperar la sesión si se produce
  // un error de conexión, servidor o autenticación.
  if (status === "error") {
    return (
      <div className="session-gate">
        <AlertCircle className="session-gate__icon" aria-hidden="true" />

        <h2>No se ha podido comprobar la sesión</h2>

        <p>Inténtalo de nuevo en unos instantes.</p>

        <button
          type="button"
          className="session-gate__button"
          onClick={() => void restoreSession()}
        >
          Reintentar
        </button>
      </div>
    );
  }

  // Mostramos la aplicación cuando conocemos
  // el estado de autenticación del usuario.
  return <>{children}</>;
};

export default SessionGate;
