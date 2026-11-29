// Reglas de negocio de usuarios: el correo no se repite, la contraseña se guarda
// cifrada y un administrador no puede quitarse a sí mismo el acceso.

const bcrypt = require('bcryptjs');
const usuariosRepository = require('../repositories/usuarios.repository');

// Código de PostgreSQL cuando se viola una restricción UNIQUE.
const VALOR_DUPLICADO = '23505';

function errorHttp(status, mensaje) {
  const error = new Error(mensaje);
  error.status = status;
  return error;
}

const correoRepetido = () => errorHttp(409, 'Ya existe un usuario con ese correo');
const noEncontrado = () => errorHttp(404, 'Usuario no encontrado');
const cifrar = (password) => bcrypt.hash(password, 10);

async function listar({ pagina, limite, buscar }) {
  const desplazamiento = (pagina - 1) * limite;
  const { filas, total } = await usuariosRepository.listar({ buscar, limite, desplazamiento });
  return { data: filas, total, pagina, limite };
}

async function crear({ nombre, email, password, rol }) {
  if (await usuariosRepository.obtenerPorEmail(email)) throw correoRepetido();
  const passwordHash = await cifrar(password);
  try {
    return await usuariosRepository.crear({ nombre, email, passwordHash, rol });
  } catch (error) {
    // Dos altas simultáneas: la restricción UNIQUE rechaza la segunda.
    if (error.code === VALOR_DUPLICADO) throw correoRepetido();
    throw error;
  }
}

async function actualizar(id, { nombre, rol, activo, password }, solicitante) {
  const actual = await usuariosRepository.obtenerPorId(id);
  if (!actual) throw noEncontrado();

  if (actual.id === solicitante.id && (activo === false || rol !== actual.rol)) {
    throw errorHttp(403, 'No puedes desactivarte ni cambiar tu propio rol');
  }

  const passwordHash = password ? await cifrar(password) : undefined;
  return usuariosRepository.actualizar(id, { nombre, rol, activo, passwordHash });
}

async function desbloquear(id) {
  const usuario = await usuariosRepository.desbloquear(id);
  if (!usuario) throw noEncontrado();
  return usuario;
}

module.exports = { listar, crear, actualizar, desbloquear };
