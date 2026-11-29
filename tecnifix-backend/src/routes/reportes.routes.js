// Rutas del dominio "reportes": resumen de ventas y productos más vendidos.
// El resumen lo ven admin (todo) y vendedor (solo sus ventas); los productos más
// vendidos, solo el admin. El almacenero no accede.

const { Router } = require('express');
const reportesController = require('../controllers/reportes.controller');
const authMiddleware = require('../middlewares/auth.middleware');
const verificarRol = require('../middlewares/rol.middleware');
const { validarConsulta } = require('../validators/reportes.validator');

const router = Router();

router.use(authMiddleware);

router.get(
  '/resumen',
  verificarRol('admin', 'vendedor'),
  validarConsulta,
  reportesController.resumen
);
router.get(
  '/productos-mas-vendidos',
  verificarRol('admin'),
  validarConsulta,
  reportesController.productosMasVendidos
);

module.exports = router;
