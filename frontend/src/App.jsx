import { useState, useEffect } from "react";
import Header from "./components/Header";
import Main from "./components/Main";
import Footer from "./components/Footer";
import "./App.css";

// Componente padre de la aplicación.
const App = () => {
  // Recuperamos el tema guardado o utilizamos Light Sport.
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem("trainflow-theme") === "dark"
      ? "dark"
      : "light";
  });

  // Aplicamos y guardamos el tema cuando cambia.
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("trainflow-theme", theme);
  }, [theme]);

  // Alternamos entre los dos temas disponibles.
  const toggleTheme = () => {
    setTheme((previousTheme) =>
      previousTheme === "light" ? "dark" : "light"
    );
  };

  return (
    <div className="app">
      <Header theme={theme} toggleTheme={toggleTheme} />
      <Main />
      <Footer />
    </div>
  );
};

export default App;