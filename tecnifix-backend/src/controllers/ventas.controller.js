// Controlador de "ventas": traduce HTTP <-> service.
// req.usuario viene del auth.middleware (usuario autenticado que vende).
// Los datos llegan ya validados en res.locals (ver ventas.validator.js).

const ventasService = require('../services/ventas.service');

async function listar(req, res, next) {
  try {
    res.json(await ventasService.listar(res.locals.query, req.usuario));
  } catch (error) {
    next(error);
  }
}

async function obtenerPorId(req, res, next) {
  try {
    res.json(await ventasService.obtenerPorId(res.locals.params.id, req.usuario));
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

async function anular(req, res, next) {
  try {
    const { id } = res.locals.params;
    res.json(await ventasService.anular(id, res.locals.body.motivo ?? null, req.usuario));
  } catch (error) {
    next(error);
  }
}

module.exports = { listar, obtenerPorId, crear, anular };
