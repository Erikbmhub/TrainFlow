// Valores locales para construir Sequelize en pruebas ordinarias.
// No sustituyen el aislamiento de red ni las guardas de integración.
export const LOCAL_TEST_DATABASE_URL = "postgresql://test:test@127.0.0.1:5432/trainflow_test";
export const OFFLINE_DATABASE_URL = "postgres://127.0.0.1:1/offline";
