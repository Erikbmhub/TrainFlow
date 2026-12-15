// Se exige coincidencia entre URL local, nombre aleatorio y marca del servidor.
export async function verifyDisposable(sequelize) {
  const name = process.env.TF023_DISPOSABLE;
  const url = new URL(process.env.DATABASE_URL);
  if (process.env.NODE_ENV !== "test" || !/^tf023_[a-f0-9]{32}$/.test(name)
      || url.hostname !== "127.0.0.1" || url.pathname !== "/" + name
      || url.search || url.hash || sequelize.config.host !== "127.0.0.1"
      || sequelize.config.database !== name) {
    throw new Error("Se requiere una base local desechable identificada para TF-023.");
  }
  const [[identity]] = await sequelize.query(`
    SELECT current_database() AS name, shobj_description(oid, 'pg_database') AS marker
    FROM pg_database WHERE datname=current_database()`);
  if (identity.name !== name || identity.marker !== "disposable:" + name)
    throw new Error("Identidad de la base desechable sin verificar.");
}
