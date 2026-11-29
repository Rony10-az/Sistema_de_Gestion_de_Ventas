// Controlador de "ventas": traduce HTTP <-> service.
// req.usuario viene del auth.middleware (usuario autenticado que vende).
// Los datos de crear llegan ya validados en res.locals (ver ventas.validator.js).

const ventasService = require('../services/ventas.service');

async function listar(req, res, next) {
  try {
    const ventas = await ventasService.listar(req.usuario);
    res.json(ventas);
  } catch (error) {
    next(error);
  }
}

async function obtenerPorId(req, res, next) {
  try {
    const venta = await ventasService.obtenerPorId(req.params.id, req.usuario);
    res.json(venta);
  } catch (error) {
    next(error);
  }
}

async function crear(req, res, next) {
  try {
    const venta = await ventasService.crear(res.locals.body, req.usuario);
    res.status(201).json(venta);
  } catch (error) {
    next(error);
  }
}

module.exports = { listar, obtenerPorId, crear };
