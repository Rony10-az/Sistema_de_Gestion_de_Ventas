// Inicio de sesión: compara la contraseña con el hash y firma un JWT. Tras 5
// intentos fallidos seguidos la cuenta se bloquea 15 minutos.
// No conoce Express (req/res); solo recibe y devuelve datos planos.

const bcrypt = require('bcryptjs');
const authRepository = require('../repositories/auth.repository');
const { firmarToken } = require('../utils/jwt.util');

const MAXIMO_INTENTOS = 5;
const MINUTOS_BLOQUEO = 15;

function cuentaBloqueada() {
  const error = new Error(
    `Cuenta bloqueada por ${MINUTOS_BLOQUEO} minutos tras ${MAXIMO_INTENTOS} intentos fallidos`
  );
  error.status = 423;
  return error;
}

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

  // Mientras dura el bloqueo ni siquiera se comprueba la contraseña.
  if (usuario.bloqueado_hasta && new Date(usuario.bloqueado_hasta) > new Date()) {
    throw cuentaBloqueada();
  }
  if (usuario.activo === false) throw credencialesIncorrectas();

  if (!(await bcrypt.compare(password, usuario.password_hash))) {
    await authRepository.registrarFallo(usuario.id, {
      maximo: MAXIMO_INTENTOS,
      minutos: MINUTOS_BLOQUEO,
    });
    throw credencialesIncorrectas();
  }
  if (usuario.intentos_fallidos || usuario.bloqueado_hasta) {
    await authRepository.limpiarFallos(usuario.id);
  }

  const { id, nombre, rol } = usuario;
  const token = firmarToken({ id, email: usuario.email, rol });
  return { token, usuario: { id, nombre, email: usuario.email, rol } };
}

module.exports = { login };
