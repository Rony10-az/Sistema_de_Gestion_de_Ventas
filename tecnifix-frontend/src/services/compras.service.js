import { apiFetch, ApiError } from '../lib/fetcher';
import { USAR_MOCKS, paginar } from '../lib/mock';
import { buscarPorId, inventarioMock, parametrosListado, ROLES_INVENTARIO, siguienteId } from './inventario-datos';
import { registrarMovimiento } from './inventario.service';

function cabecera(compra, proveedores) {
  const { items, ...datos } = compra;
  return { ...datos, proveedor_nombre: proveedores.find((p) => p.id === compra.proveedor_id)?.razon_social };
}

function detalle(compra, proveedores, productos) {
  return {
    ...cabecera(compra, proveedores),
    items: compra.items.map((item) => {
      const producto = productos.find((p) => p.id === item.producto_id);
      return { ...item, sku: producto?.sku, producto_nombre: producto?.nombre };
    }),
  };
}

export function listarCompras(filtros = {}) {
  if (!USAR_MOCKS) return apiFetch(`/compras?${parametrosListado(filtros)}`);
  return inventarioMock(({ compras, proveedores }) => paginar(compras.map((c) => cabecera(c, proveedores)), {
    ...filtros, camposBusqueda: ['proveedor_nombre'],
  }), { roles: ROLES_INVENTARIO });
}

export function obtenerCompra(id) {
  if (!USAR_MOCKS) return apiFetch(`/compras/${id}`);
  return inventarioMock(({ compras, proveedores, productos }) =>
    detalle(buscarPorId(compras, id, 'Compra no encontrada'), proveedores, productos),
  { roles: ROLES_INVENTARIO });
}

export function crearCompra(datos) {
  if (!USAR_MOCKS) return apiFetch('/compras', { method: 'POST', body: datos });
  return inventarioMock(({ compras, proveedores, productos, movimientos }, usuario) => {
    if (!proveedores.some((p) => p.id === datos.proveedor_id)) {
      throw new ApiError(400, 'Datos inválidos', { proveedor_id: 'El proveedor no existe' });
    }
    const id = siguienteId(compras);
    const fecha = new Date().toISOString();
    const primerItem = siguienteId(compras.flatMap((c) => c.items));
    const vistos = new Set();
    let totalCentimos = 0;
    const items = datos.items.map((item, indice) => {
      const producto = productos.find((p) => p.id === item.producto_id && p.activo);
      if (!producto || vistos.has(item.producto_id)) {
        throw new ApiError(400, 'Datos inválidos', {
          [`items.${indice}.producto_id`]: producto ? 'El producto está repetido' : 'El producto no está disponible',
        });
      }
      vistos.add(item.producto_id);
      const centimos = Math.round(item.costo_unitario * 100) * item.cantidad;
      totalCentimos += centimos;
      registrarMovimiento(movimientos, producto, usuario, {
        tipo: 'entrada', cantidad: item.cantidad, fecha, referencia: `compra:${id}`, motivo: null,
      });
      return { ...item, id: primerItem + indice, subtotal: centimos / 100 };
    });
    const compra = { id, proveedor_id: datos.proveedor_id, usuario_id: usuario.id, usuario_nombre: usuario.nombre,
      fecha, total: totalCentimos / 100, items };
    compras.unshift(compra);
    return detalle(compra, proveedores, productos);
  }, { guardar: true, roles: ROLES_INVENTARIO });
}
