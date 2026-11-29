// Límite de intentos de inicio de sesión por dirección IP. Complementa el
// bloqueo por cuenta: frena a quien prueba muchos correos distintos.
// Solo cuentan los intentos que fallan.

const rateLimit = require('express-rate-limit');

function crearLimiteLogin(limite) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: limite,
    skipSuccessfulRequests: true,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: 'Demasiados intentos. Espera 15 minutos y vuelve a probar' },
  });
}

module.exports = crearLimiteLogin;
