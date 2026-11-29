import { apiFetch, ApiError } from '../lib/fetcher';
import { USAR_MOCKS } from '../lib/mock';
import { buscarPorId, inventarioMock, siguienteId } from './inventario-datos';

export function registrarMovimiento(movimientos, producto, usuario, datos) {
  producto.stock += datos.cantidad;
  const movimiento = {
    id: siguienteId(movimientos), producto_id: producto.id, stock_resultante: producto.stock,
    usuario_id: usuario.id, usuario_nombre: usuario.nombre, ...datos,
  };
  movimientos.unshift(movimiento);
  return movimiento;
}

export function ajustarStock(datos) {
  if (!USAR_MOCKS) return apiFetch('/inventario/ajustes', { method: 'POST', body: datos });
  return inventarioMock(({ productos, movimientos }, usuario) => {
    const producto = buscarPorId(productos, datos.producto_id, 'Producto no encontrado');
    if (producto.stock + datos.cantidad < 0) throw new ApiError(409, 'El ajuste dejaría el stock en negativo');
    const { usuario_nombre, ...movimiento } = registrarMovimiento(movimientos, producto, usuario, {
      tipo: 'ajuste', cantidad: datos.cantidad, fecha: new Date().toISOString(), referencia: null, motivo: datos.motivo,
    });
    return movimiento;
  }, { guardar: true, roles: ['admin'] });
}
