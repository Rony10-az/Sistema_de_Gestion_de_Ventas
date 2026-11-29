// Catálogo público de la tienda: SIN sesión y solo de lectura. Las rutas internas
// (/productos, /categorias) siguen exigiendo token.

const { Router } = require('express');
const tiendaController = require('../controllers/tienda.controller');
const { validarConsulta, validarId } = require('../validators/tienda.validator');

const router = Router();

router.get('/categorias', tiendaController.listarCategorias);
router.get('/productos', validarConsulta, tiendaController.listarProductos);
router.get('/productos/:id', validarId, tiendaController.obtenerProducto);

module.exports = router;
