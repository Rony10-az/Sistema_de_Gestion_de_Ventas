// Consulta que hace cada petición protegida para saber si el usuario sigue activo.

const pool = require('../config/database');

async function buscarPorId(id) {
  const { rows } = await pool.query(
    'SELECT id, nombre, email, rol, activo FROM usuarios WHERE id = $1',
    [id]
  );
  return rows[0];
}

module.exports = { buscarPorId };
