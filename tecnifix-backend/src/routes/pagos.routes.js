// Rutas del dominio "pagos": simular el cobro antes de registrar la venta.
// Solo admin y vendedor, igual que las ventas. No guarda nada en la base.

const { Router } = require('express');
const pagosController = require('../controllers/pagos.controller');
const authMiddleware = require('../middlewares/auth.middleware');
const verificarRol = require('../middlewares/rol.middleware');
const { validarSimulacion } = require('../validators/pagos.validator');

const router = Router();

router.use(authMiddleware, verificarRol('admin', 'vendedor'));

router.post('/simular', validarSimulacion, pagosController.simular);

module.exports = router;
