// Rutas del dominio "usuarios". Solo el admin. No hay DELETE: un usuario se
// desactiva, porque sus ventas y compras lo siguen usando.

const { Router } = require('express');
const usuariosController = require('../controllers/usuarios.controller');
const authMiddleware = require('../middlewares/auth.middleware');
const verificarRol = require('../middlewares/rol.middleware');
const {
  validarUsuarioNuevo,
  validarUsuarioEditado,
  validarId,
  validarConsulta,
} = require('../validators/usuarios.validator');

const router = Router();

router.use(authMiddleware, verificarRol('admin'));

router.get('/', validarConsulta, usuariosController.listar);
router.post('/', validarUsuarioNuevo, usuariosController.crear);
router.put('/:id', validarId, validarUsuarioEditado, usuariosController.actualizar);
router.patch('/:id/desbloquear', validarId, usuariosController.desbloquear);

module.exports = router;
