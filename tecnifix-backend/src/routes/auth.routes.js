// Rutas del dominio "auth": solo el inicio de sesión. Las cuentas las crea el
// admin en /usuarios; no hay registro público.

const { Router } = require('express');
const authController = require('../controllers/auth.controller');
const { validarLogin } = require('../validators/auth.validator');

const router = Router();

router.post('/login', validarLogin, authController.login);

module.exports = router;
