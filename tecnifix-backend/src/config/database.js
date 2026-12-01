// Pool de conexiones a PostgreSQL. Todos los repositorios importan este pool
// para ejecutar queries; ningún otro archivo debe crear su propia conexión.

const { Pool } = require('pg');
const env = require('./env');
const conexion = require('./conexion');

const pool = new Pool(conexion(env.db));

// Sin este manejador, un corte en una conexión inactiva tumba el proceso.
pool.on('error', (error) => console.error('Error en PostgreSQL:', error.message));

module.exports = pool;
