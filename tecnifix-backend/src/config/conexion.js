// Arma los datos de conexión a PostgreSQL a partir de la configuración. La usan
// el pool de la API y la herramienta de base de datos.

function conexion(db) {
  const datos = db.url
    ? { connectionString: db.url }
    : {
        host: db.host,
        port: db.port,
        database: db.database,
        user: db.user,
        password: db.password,
      };

  if (db.ssl) {
    // Sin certificado propio la conexión se cifra pero no se verifica el servidor.
    datos.ssl = db.sslCa ? { ca: db.sslCa } : { rejectUnauthorized: false };
  }
  return datos;
}

module.exports = conexion;
