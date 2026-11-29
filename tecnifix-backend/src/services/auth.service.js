// Inicio de sesión: compara la contraseña con el hash y firma un JWT.
// No conoce Express (req/res); solo recibe y devuelve datos planos.

const bcrypt = require('bcryptjs');
const authRepository = require('../repositories/auth.repository');
const { firmarToken } = require('../utils/jwt.util');

// El mismo error para correo, contraseña o cuenta desactivada: así no se
// revela qué correos existen.
function credencialesIncorrectas() {
  const error = new Error('Correo o contraseña incorrectos');
  error.status = 401;
  return error;
}

async function login({ email, password }) {
  const usuario = await authRepository.buscarPorEmail(email);
  if (!usuario) throw credencialesIncorrectas();

  const passwordValido = await bcrypt.compare(password, usuario.password_hash);
  if (!passwordValido || usuario.activo === false) throw credencialesIncorrectas();

  const { id, nombre, rol } = usuario;
  const token = firmarToken({ id, email: usuario.email, rol });
  return { token, usuario: { id, nombre, email: usuario.email, rol } };
}

module.exports = { login };
