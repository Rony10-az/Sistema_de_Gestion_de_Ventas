// Consulta que necesita el inicio de sesión. La gestión de usuarios está en
// usuarios.repository.js.

const pool = require('../config/database');

async function buscarPorEmail(email) {
  const { rows } = await pool.query('SELECT * FROM usuarios WHERE LOWER(email) = LOWER($1)', [
    email,
  ]);
  return rows[0];
}

// Suma un intento fallido; al quinto bloquea la cuenta 15 minutos. Si el bloqueo
// anterior ya venció, la cuenta empieza de nuevo. Es un solo UPDATE para que dos
// intentos simultáneos no se pisen.
async function registrarFallo(id, { maximo, minutos }) {
  await pool.query(
    `UPDATE usuarios SET
       intentos_fallidos = CASE WHEN bloqueado_hasta <= NOW() THEN 1
                                ELSE intentos_fallidos + 1 END,
       bloqueado_hasta = CASE
         WHEN (CASE WHEN bloqueado_hasta <= NOW() THEN 1 ELSE intentos_fallidos + 1 END) >= $2
         THEN NOW() + make_interval(mins => $3) END
     WHERE id = $1`,
    [id, maximo, minutos]
  );
}

async function limpiarFallos(id) {
  await pool.query(
    'UPDATE usuarios SET intentos_fallidos = 0, bloqueado_hasta = NULL WHERE id = $1',
    [id]
  );
}

module.exports = { buscarPorEmail, registrarFallo, limpiarFallos };
