// Rutas del dominio "ventas": registrar una venta y consultarla.
// Solo admin y vendedor. El vendedor ve únicamente sus ventas (ventas.service).

const { Router } = require('express');
const ventasController = require('../controllers/ventas.controller');
const authMiddleware = require('../middlewares/auth.middleware');
const verificarRol = require('../middlewares/rol.middleware');
const { validarVenta, validarId, validarConsulta } = require('../validators/ventas.validator');

const router = Router();

router.use(authMiddleware, verificarRol('admin', 'vendedor'));

router.get('/', validarConsulta, ventasController.listar);
router.get('/:id', validarId, ventasController.obtenerPorId);
router.post('/', validarVenta, ventasController.crear);

module.exports = router;
