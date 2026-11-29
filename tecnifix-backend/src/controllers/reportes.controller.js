// Controlador de "reportes": traduce HTTP <-> service.
// Los datos llegan ya validados en res.locals (ver reportes.validator.js).

const reportesService = require('../services/reportes.service');

async function resumen(req, res, next) {
  try {
    res.json(await reportesService.resumen(res.locals.query, req.usuario));
  } catch (error) {
    next(error);
  }
}

async function productosMasVendidos(req, res, next) {
  try {
    res.json(await reportesService.productosMasVendidos(res.locals.query));
  } catch (error) {
    next(error);
  }
}

module.exports = { resumen, productosMasVendidos };
