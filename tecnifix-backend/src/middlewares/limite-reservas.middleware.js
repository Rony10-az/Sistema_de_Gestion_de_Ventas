// Límite de reservas por dirección IP: la ruta es pública y sin él cualquiera
// podría llenar la base. Cuentan todas las peticiones.

const rateLimit = require('express-rate-limit');

function crearLimiteReservas(limite) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: limite,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: 'Demasiadas reservas. Espera 15 minutos y vuelve a probar' },
  });
}

module.exports = crearLimiteReservas;
