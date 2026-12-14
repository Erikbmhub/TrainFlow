import { useContext } from "react";
import { AuthContext } from "../context/AuthContext";
import type { AuthContextValue } from "../types/auth.types";

// Proporcionamos acceso al contexto de autenticación.
export const useAuth = (): AuthContextValue => {
  const context = useContext(AuthContext);

  // Detectamos el uso del hook fuera de AuthProvider.
  if (context === undefined) {
    throw new Error("useAuth debe utilizarse dentro de AuthProvider.");
  }

  return context;
};
