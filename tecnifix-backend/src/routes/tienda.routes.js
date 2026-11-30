// Tienda pública, SIN sesión: catálogo de solo lectura y envío de reservas. Las
// rutas internas (/productos, /categorias, /reservas) siguen exigiendo token.

const { Router } = require('express');
const env = require('../config/env');
const crearLimiteReservas = require('../middlewares/limite-reservas.middleware');
const tiendaController = require('../controllers/tienda.controller');
const reservasController = require('../controllers/reservas.controller');
const { validarReserva } = require('../validators/reservas.validator');
const { validarConsulta, validarId } = require('../validators/tienda.validator');

const router = Router();

router.get('/categorias', tiendaController.listarCategorias);
router.get('/productos', validarConsulta, tiendaController.listarProductos);
router.get('/productos/:id', validarId, tiendaController.obtenerProducto);
router.post(
  '/reservas',
  crearLimiteReservas(env.limiteReservas),
  validarReserva,
  reservasController.crear
);

module.exports = router;
