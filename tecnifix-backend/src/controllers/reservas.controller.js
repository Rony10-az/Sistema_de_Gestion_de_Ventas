// Controlador de reservas: traduce HTTP <-> service.

const reservasService = require('../services/reservas.service');

async function crear(req, res, next) {
  try {
    res.status(201).json(await reservasService.crear(res.locals.body));
  } catch (error) {
    next(error);
  }
}

async function listar(req, res, next) {
  try {
    res.json(await reservasService.listar(res.locals.query));
  } catch (error) {
    next(error);
  }
}

async function cambiarEstado(req, res, next) {
  try {
    res.json(await reservasService.cambiarEstado(res.locals.params.id, res.locals.body.estado));
  } catch (error) {
    next(error);
  }
}

module.exports = { crear, listar, cambiarEstado };
