// Sin dotenv ni configuración de desarrollo. Solo la base verificada por la suite.
const name = process.env.TF023_DISPOSABLE;
const url = new URL(process.env.DATABASE_URL);
if (process.env.NODE_ENV !== "test" || !/^tf023_[a-f0-9]{32}$/.test(name)
    || url.protocol !== "postgres:" || url.hostname !== "127.0.0.1"
    || !url.port || url.pathname !== "/" + name || url.search || url.hash) {
  throw new Error("Destino de ensayo TF-023 no permitido");
}
module.exports = {
  test: {
    dialect: "postgres", host: "127.0.0.1", port: Number(url.port), database: name,
    username: decodeURIComponent(url.username), password: decodeURIComponent(url.password),
    logging: false,
  },
};
