// SQL de la gestión de usuarios. Nunca devuelve password_hash.
// El inicio de sesión usa auth.repository.js.

const pool = require('../config/database');

const COLUMNAS = 'id, nombre, email, rol, activo, intentos_fallidos, bloqueado_hasta, creado_en';
const FILTRO = 'WHERE nombre ILIKE $1 OR email ILIKE $1';

// Los caracteres % y _ son comodines en ILIKE: se escapan para buscarlos tal cual.
const patron = (texto) => `%${texto.replace(/[\\%_]/g, '\\$&')}%`;

async function listar({ buscar, limite, desplazamiento }) {
  const filtro = patron(buscar);
  const [filas, conteo] = await Promise.all([
    pool.query(
      `SELECT ${COLUMNAS} FROM usuarios ${FILTRO} ORDER BY nombre, id LIMIT $2 OFFSET $3`,
      [filtro, limite, desplazamiento]
    ),
    pool.query(`SELECT COUNT(*)::int AS total FROM usuarios ${FILTRO}`, [filtro]),
  ]);
  return { filas: filas.rows, total: conteo.rows[0].total };
}

async function obtenerPorId(id) {
  const { rows } = await pool.query(`SELECT ${COLUMNAS} FROM usuarios WHERE id = $1`, [id]);
  return rows[0];
}

async function obtenerPorEmail(email) {
  const { rows } = await pool.query('SELECT id FROM usuarios WHERE LOWER(email) = LOWER($1)', [
    email,
  ]);
  return rows[0];
}

async function crear({ nombre, email, passwordHash, rol }) {
  const { rows } = await pool.query(
    `INSERT INTO usuarios (nombre, email, password_hash, rol)
     VALUES ($1, $2, $3, $4) RETURNING ${COLUMNAS}`,
    [nombre, email, passwordHash, rol]
  );
  return rows[0];
}

// "activo" y la contraseña que no llegan conservan su valor.
async function actualizar(id, { nombre, rol, activo, passwordHash }) {
  const { rows } = await pool.query(
    `UPDATE usuarios SET nombre = $1, rol = $2, activo = COALESCE($3, activo),
       password_hash = COALESCE($4, password_hash)
     WHERE id = $5 RETURNING ${COLUMNAS}`,
    [nombre, rol, activo ?? null, passwordHash ?? null, id]
  );
  return rows[0];
}

async function desbloquear(id) {
  const { rows } = await pool.query(
    `UPDATE usuarios SET intentos_fallidos = 0, bloqueado_hasta = NULL
     WHERE id = $1 RETURNING ${COLUMNAS}`,
    [id]
  );
  return rows[0];
}

module.exports = { listar, obtenerPorId, obtenerPorEmail, crear, actualizar, desbloquear };
