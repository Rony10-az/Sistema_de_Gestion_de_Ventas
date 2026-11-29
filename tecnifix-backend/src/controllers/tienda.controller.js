// Controlador del catálogo público: traduce HTTP <-> service.

const tiendaService = require('../services/tienda.service');

async function listarCategorias(req, res, next) {
  try {
    res.json(await tiendaService.listarCategorias());
  } catch (error) {
    next(error);
  }
}

async function listarProductos(req, res, next) {
  try {
    res.json(await tiendaService.listarProductos(res.locals.query));
  } catch (error) {
    next(error);
  }
}

async function obtenerProducto(req, res, next) {
  try {
    res.json(await tiendaService.obtenerProducto(res.locals.params.id));
  } catch (error) {
    next(error);
  }
}

module.exports = { listarCategorias, listarProductos, obtenerProducto };
