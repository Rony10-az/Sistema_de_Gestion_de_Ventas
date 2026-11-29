// Controlador de "auth": traduce HTTP <-> service.
// Los datos llegan validados en res.locals (ver auth.validator.js).

const authService = require('../services/auth.service');

async function login(req, res, next) {
  try {
    res.json(await authService.login(res.locals.body));
  } catch (error) {
    next(error);
  }
}

module.exports = { login };
