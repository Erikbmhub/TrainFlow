import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "./index.css";
import App from "./App.jsx";

// Renderizamos la aplicación en el elemento raíz del HTML.
createRoot(document.getElementById("root")).render(
  <StrictMode>
    {/* Habilitamos la navegación entre páginas. */}
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
