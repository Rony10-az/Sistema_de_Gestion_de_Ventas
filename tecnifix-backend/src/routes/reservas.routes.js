// Lista de reservas de la tienda para quien las atiende: admin y vendedor.
// La reserva se crea sin sesión en POST /tienda/reservas (tienda.routes.js).

const { Router } = require('express');
const reservasController = require('../controllers/reservas.controller');
const authMiddleware = require('../middlewares/auth.middleware');
const verificarRol = require('../middlewares/rol.middleware');
const { validarConsulta, validarId, validarCambioEstado } = require('../validators/reservas.validator');

const router = Router();

router.use(authMiddleware, verificarRol('admin', 'vendedor'));

router.get('/', validarConsulta, reservasController.listar);
router.patch('/:id/estado', validarId, validarCambioEstado, reservasController.cambiarEstado);

module.exports = router;
