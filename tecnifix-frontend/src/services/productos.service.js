import { apiFetch, ApiError } from '../lib/fetcher';
import { USAR_MOCKS, paginar } from '../lib/mock';
import { buscarPorId, inventarioMock, ordenarPor, parametrosListado, ROLES_INVENTARIO, siguienteId } from './inventario-datos';

const buscarProducto = (productos, id) => buscarPorId(productos, id, 'Producto no encontrado');

function productoVisible(producto, categorias, rol) {
  const { precio_compra, precio_venta, ...datos } = producto;
  return {
    ...datos,
    categoria_nombre: categorias.find((categoria) => categoria.id === producto.categoria_id)?.nombre,
    ...(rol === 'almacenero' ? {} : { precio_compra, precio_venta }),
  };
}

export function listarProductos({ categoria, stockBajo = false, ...filtros } = {}) {
  if (!USAR_MOCKS) return apiFetch(`/productos?${parametrosListado({ ...filtros, categoria, stockBajo })}`);
  return inventarioMock(({ productos, categorias }, { rol }) => {
    const visibles = productos.filter((p) =>
      (!categoria || p.categoria_id === Number(categoria)) &&
      (rol !== 'vendedor' || p.activo) &&
      (!stockBajo || (p.activo && p.stock <= p.stock_minimo)),
    );
    const resultado = paginar(ordenarPor(visibles, 'nombre'), { ...filtros, camposBusqueda: ['nombre', 'sku'] });
    return { ...resultado, data: resultado.data.map((p) => productoVisible(p, categorias, rol)) };
  });
}

export function obtenerProducto(id) {
  if (!USAR_MOCKS) return apiFetch(`/productos/${id}`);
  return inventarioMock(({ productos, categorias }, { rol }) => {
    const producto = buscarProducto(productos, id);
    if (rol === 'vendedor' && !producto.activo) throw new ApiError(404, 'Producto no encontrado');
    return productoVisible(producto, categorias, rol);
  });
}

function guardarProducto(id, datos, token) {
  if (!USAR_MOCKS) return apiFetch(id ? `/productos/${id}` : '/productos', {
    method: id ? 'PUT' : 'POST', body: datos, token,
  });
  return inventarioMock(({ productos, categorias }, { rol }) => {
    const actual = id ? buscarProducto(productos, id) : null;
    const sku = datos.sku.trim().toUpperCase();
    if (!categorias.some((c) => c.id === datos.categoria_id)) {
      throw new ApiError(400, 'Datos inválidos', { categoria_id: 'La categoría no existe' });
    }
    if (productos.some((p) => p.id !== actual?.id && p.sku === sku)) {
      throw new ApiError(409, 'Ya existe un producto con ese SKU', { sku: 'Este SKU ya está registrado' });
    }
    if (actual && rol === 'almacenero' && ['precio_compra', 'precio_venta'].some(
      (campo) => datos[campo] !== undefined && datos[campo] !== actual[campo],
    )) {
      throw new ApiError(403, 'Solo el administrador puede cambiar precios');
    }
    const producto = { ...datos, sku, nombre: datos.nombre.trim() };
    if (actual) Object.assign(actual, producto, { stock: actual.stock, id: actual.id });
    else productos.push({ ...producto, id: siguienteId(productos), stock: 0, activo: true });
    return productoVisible(actual ?? productos.at(-1), categorias, rol);
  }, { guardar: true, roles: ROLES_INVENTARIO, token });
}

export function crearProducto(datos, token) {
  return guardarProducto(null, datos, token);
}

export function actualizarProducto(id, datos, token) {
  return guardarProducto(id, datos, token);
}

export function eliminarProducto(id, token) {
  if (!USAR_MOCKS) return apiFetch(`/productos/${id}`, { method: 'DELETE', token });
  return inventarioMock(({ productos }) => {
    buscarProducto(productos, id).activo = false;
    return null;
  }, { guardar: true, roles: ROLES_INVENTARIO, token });
}

export function listarMovimientos(id, filtros = {}) {
  if (!USAR_MOCKS) return apiFetch(`/productos/${id}/movimientos?${parametrosListado(filtros)}`);
  return inventarioMock(({ productos, movimientos }) => {
    buscarProducto(productos, id);
    return paginar(movimientos.filter((m) => m.producto_id === Number(id)), filtros);
  }, { roles: ROLES_INVENTARIO });
}
