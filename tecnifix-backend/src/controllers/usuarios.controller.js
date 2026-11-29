// Controlador de "usuarios": traduce HTTP <-> service.
// Los datos llegan ya validados en res.locals (ver usuarios.validator.js).

const usuariosService = require('../services/usuarios.service');

async function listar(req, res, next) {
  try {
    res.json(await usuariosService.listar(res.locals.query));
  } catch (error) {
    next(error);
  }
}

async function crear(req, res, next) {
  try {
    res.status(201).json(await usuariosService.crear(res.locals.body));
  } catch (error) {
    next(error);
  }
}

async function actualizar(req, res, next) {
  try {
    const { id } = res.locals.params;
    res.json(await usuariosService.actualizar(id, res.locals.body, req.usuario));
  } catch (error) {
    next(error);
  }
}

async function desbloquear(req, res, next) {
  try {
    res.json(await usuariosService.desbloquear(res.locals.params.id));
  } catch (error) {
    next(error);
  }
}

module.exports = { listar, crear, actualizar, desbloquear };
