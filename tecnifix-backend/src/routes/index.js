// Punto único donde se registran todas las rutas de la API.
// Importante: las rutas NO llevan prefijo /api/, cada dominio se monta
// directo en la raíz (ej. /auth, /productos, /clientes, /ventas).

const { Router } = require('express');

const authRoutes = require('./auth.routes');
const productosRoutes = require('./productos.routes');
const clientesRoutes = require('./clientes.routes');
const ventasRoutes = require('./ventas.routes');
const categoriasRoutes = require('./categorias.routes');
const proveedoresRoutes = require('./proveedores.routes');
const comprasRoutes = require('./compras.routes');
const inventarioRoutes = require('./inventario.routes');
const pagosRoutes = require('./pagos.routes');
const reportesRoutes = require('./reportes.routes');
const usuariosRoutes = require('./usuarios.routes');
const tiendaRoutes = require('./tienda.routes');
const healthRoutes = require('./health.routes');
const reservasRoutes = require('./reservas.routes');

const router = Router();

router.use('/auth', authRoutes);
router.use('/productos', productosRoutes);
router.use('/clientes', clientesRoutes);
router.use('/ventas', ventasRoutes);
router.use('/categorias', categoriasRoutes);
router.use('/proveedores', proveedoresRoutes);
router.use('/compras', comprasRoutes);
router.use('/inventario', inventarioRoutes);
router.use('/pagos', pagosRoutes);
router.use('/reportes', reportesRoutes);
router.use('/usuarios', usuariosRoutes);
router.use('/tienda', tiendaRoutes);
router.use('/health', healthRoutes);
router.use('/reservas', reservasRoutes);

module.exports = router;
