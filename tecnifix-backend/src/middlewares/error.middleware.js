// Middleware de error centralizado. Cualquier controlador que llame a
// next(error) termina aquí. Los errores previstos traen "status" (4xx) y su
// mensaje se muestra; el resto responde 500 sin revelar detalles internos.

// Errores que lanza express.json() al leer el cuerpo.
const MENSAJES_DEL_CUERPO = {
  'entity.parse.failed': 'El cuerpo no es un JSON válido',
  'entity.too.large': 'El cuerpo es demasiado grande',
};

function errorMiddleware(err, req, res, next) { // eslint-disable-line no-unused-vars
  const status = err.status >= 400 && err.status < 500 ? err.status : 500;

  if (status === 500) {
    console.error(err);
    return res.status(500).json({ error: 'Error interno' });
  }

  const error = MENSAJES_DEL_CUERPO[err.type] || err.message;
  return res.status(status).json(err.campos ? { error, campos: err.campos } : { error });
}

module.exports = errorMiddleware;
