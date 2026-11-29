// Rutas del dominio "ventas": registrar una venta, consultarla y anularla.
// Solo admin y vendedor; anular, solo admin. El vendedor ve únicamente sus ventas
// (ventas.service).

const { Router } = require('express');
const ventasController = require('../controllers/ventas.controller');
const authMiddleware = require('../middlewares/auth.middleware');
const verificarRol = require('../middlewares/rol.middleware');
const {
  validarVenta,
  validarId,
  validarConsulta,
  validarAnulacion,
} = require('../validators/ventas.validator');

const router = Router();

router.use(authMiddleware, verificarRol('admin', 'vendedor'));

router.get('/', validarConsulta, ventasController.listar);
router.get('/:id', validarId, ventasController.obtenerPorId);
router.post('/', validarVenta, ventasController.crear);
router.patch('/:id/anular', verificarRol('admin'), validarId, validarAnulacion, ventasController.anular);

module.exports = router;
