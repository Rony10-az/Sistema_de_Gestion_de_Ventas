// Controlador de "pagos": traduce HTTP <-> service.
// Los datos llegan ya validados en res.locals (ver pagos.validator.js).

const pagosService = require('../services/pagos.service');

function simular(req, res, next) {
  try {
    res.json(pagosService.evaluarPago(res.locals.body));
  } catch (error) {
    next(error);
  }
}

module.exports = { simular };
