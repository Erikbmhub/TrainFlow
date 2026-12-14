import { createContext } from "react";
import type { AuthContextValue } from "../types/auth.types";

// Creamos el contexto compartido de autenticación.
// Su valor será proporcionado por AuthProvider.
export const AuthContext = createContext<AuthContextValue | undefined>(
  undefined,
);
