// El ensayo aislado no comparte los puertos de desarrollo.
const isolated = process.env.TF023_E2E_LOCAL === "1";
export const FRONTEND = isolated ? "http://localhost:5273" : "http://localhost:5173";
export const BACKEND = isolated ? "http://localhost:3101" : "http://localhost:3001";
