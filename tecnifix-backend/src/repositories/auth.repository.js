// Consulta que necesita el inicio de sesión. La gestión de usuarios está en
// usuarios.repository.js.

const pool = require('../config/database');

async function buscarPorEmail(email) {
  const { rows } = await pool.query('SELECT * FROM usuarios WHERE LOWER(email) = LOWER($1)', [
    email,
  ]);
  return rows[0];
}

module.exports = { buscarPorEmail };
