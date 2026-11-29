import { apiFetch, ApiError } from '../lib/fetcher';
import { USAR_MOCKS, paginar } from '../lib/mock';
import { buscarPorId, inventarioMock, ordenarPor, parametrosListado, ROLES_INVENTARIO, siguienteId } from './inventario-datos';

export function listarProveedores(filtros = {}) {
  if (!USAR_MOCKS) return apiFetch(`/proveedores?${parametrosListado(filtros)}`);
  return inventarioMock(({ proveedores }) => paginar(ordenarPor(proveedores, 'razon_social'), {
    ...filtros, camposBusqueda: ['razon_social', 'ruc'],
  }));
}

export function guardarProveedor(datos, id) {
  const cuerpo = { ruc: datos.ruc.trim(), razon_social: datos.razon_social.trim(), telefono: datos.telefono?.trim() || null };
  if (!USAR_MOCKS) return apiFetch(id ? `/proveedores/${id}` : '/proveedores', {
    method: id ? 'PUT' : 'POST', body: cuerpo,
  });
  return inventarioMock(({ proveedores }) => {
    const actual = id ? buscarPorId(proveedores, id, 'Proveedor no encontrado') : null;
    if (proveedores.some((p) => p.id !== actual?.id && p.ruc === cuerpo.ruc)) {
      throw new ApiError(409, 'Ya existe un proveedor con ese RUC', { ruc: 'Este RUC ya está registrado' });
    }
    if (actual) return Object.assign(actual, cuerpo);
    const nuevo = { id: siguienteId(proveedores), ...cuerpo };
    proveedores.push(nuevo);
    return nuevo;
  }, { guardar: true, roles: ROLES_INVENTARIO });
}
