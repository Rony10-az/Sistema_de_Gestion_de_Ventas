// Catálogo que ve el cliente de la tienda, sin iniciar sesión. Solo muestra
// productos activos.

const tiendaRepository = require('../repositories/tienda.repository');

async function listarCategorias() {
  return tiendaRepository.listarCategorias();
}

async function listarProductos({ pagina, limite, buscar, categoria }) {
  const desplazamiento = (pagina - 1) * limite;
  const { filas, total } = await tiendaRepository.listarProductos({
    buscar,
    categoria,
    limite,
    desplazamiento,
  });
  return { data: filas, total, pagina, limite };
}

// Un producto desactivado responde igual que uno que no existe.
async function obtenerProducto(id) {
  const producto = await tiendaRepository.obtenerProducto(id);
  if (!producto) {
    const error = new Error('Producto no encontrado');
    error.status = 404;
    throw error;
  }
  return producto;
}

module.exports = { listarCategorias, listarProductos, obtenerProducto };
