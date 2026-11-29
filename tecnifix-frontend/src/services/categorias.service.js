import { apiFetch, ApiError } from '../lib/fetcher';
import { USAR_MOCKS, paginar } from '../lib/mock';
import { buscarPorId, inventarioMock, ordenarPor, parametrosListado, ROLES_INVENTARIO, siguienteId } from './inventario-datos';

export function listarCategorias(filtros = {}) {
  if (!USAR_MOCKS) return apiFetch(`/categorias?${parametrosListado(filtros)}`);
  return inventarioMock(({ categorias }) =>
    paginar(ordenarPor(categorias, 'nombre'), { ...filtros, camposBusqueda: ['nombre'] }),
  );
}

export function guardarCategoria(datos, id) {
  const nombre = datos.nombre.trim();
  if (!USAR_MOCKS) return apiFetch(id ? `/categorias/${id}` : '/categorias', {
    method: id ? 'PUT' : 'POST', body: { nombre },
  });
  return inventarioMock(({ categorias }) => {
    const actual = id ? buscarPorId(categorias, id, 'Categoría no encontrada') : null;
    if (categorias.some((c) => c.id !== actual?.id && c.nombre.toLowerCase() === nombre.toLowerCase())) {
      throw new ApiError(409, 'Ya existe una categoría con ese nombre', { nombre: 'Este nombre ya está registrado' });
    }
    if (actual) return Object.assign(actual, { nombre });
    const nueva = { id: siguienteId(categorias), nombre };
    categorias.push(nueva);
    return nueva;
  }, { guardar: true, roles: ROLES_INVENTARIO });
}
