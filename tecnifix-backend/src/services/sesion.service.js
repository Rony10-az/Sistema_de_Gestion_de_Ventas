// Un token firmado no basta: el usuario puede haber sido desactivado o haber
// cambiado de rol después de iniciar sesión. Manda lo que diga la base.

const sesionRepository = require('../repositories/sesion.repository');

// Devuelve el usuario vigente, o null si el token ya no debe aceptarse.
async function usuarioDeSesion({ id }) {
  const usuario = await sesionRepository.buscarPorId(id);
  if (!usuario || !usuario.activo) return null;

  const { nombre, email, rol } = usuario;
  return { id: usuario.id, nombre, email, rol };
}

module.exports = { usuarioDeSesion };
