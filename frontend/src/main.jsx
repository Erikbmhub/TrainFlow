import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "./index.css";
import App from "./App.jsx";
import { AuthProvider } from "./context/AuthProvider";
import SessionGate from "./components/SessionGate";

// Renderizamos la aplicación en el elemento raíz del HTML.
createRoot(document.getElementById("root")).render(
  <StrictMode>
    {/* Habilitamos la navegación entre páginas. */}
    <BrowserRouter>
      <AuthProvider>
        <SessionGate>
          <App />
        </SessionGate>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
