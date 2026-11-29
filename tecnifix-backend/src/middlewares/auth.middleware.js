// Verifica el JWT enviado en el header Authorization: "Bearer <token>" y que su
// usuario siga activo. Deja en req.usuario los datos y el rol actuales; si no,
// corta la petición con 401 antes de llegar al controlador.

const { verificarToken } = require('../utils/jwt.util');
const sesionService = require('../services/sesion.service');

async function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Token no proporcionado' });
  }

  let datos;
  try {
    datos = verificarToken(authHeader.split(' ')[1]);
  } catch {
    return res.status(401).json({ error: 'Token inválido o expirado' });
  }

  try {
    const usuario = await sesionService.usuarioDeSesion(datos);
    if (!usuario) {
      return res.status(401).json({ error: 'Tu sesión ya no es válida' });
    }
    req.usuario = usuario;
    return next();
  } catch (error) {
    // Un fallo de la base no es un token inválido: lo atiende error.middleware.
    return next(error);
  }
}

module.exports = authMiddleware;
