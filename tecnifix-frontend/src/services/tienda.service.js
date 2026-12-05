import { apiFetch } from '../lib/fetcher';
import { USAR_MOCKS, simular } from '../lib/mock';
import { CATEGORIAS, PRODUCTOS } from '../mocks/tienda.mock';

export const DEMO_TIENDA = USAR_MOCKS;
export const FOTO_GENERICA = '/imagenes/haro/escudo-tecnifix.webp';
const LIMITE_PAGINA = 100;
const PUBLICA = { token: '' };

export function normalizarBusqueda(texto) {
  return texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

export function adaptarProducto(producto) {
  return {
    ...producto,
    slug: String(producto.id),
    imagenes: [producto.imagen_url || FOTO_GENERICA],
    resumen: producto.descripcion ?? '',
    ficha: [],
    para: [],
  };
}

export function listarCategoriasTienda() {
  if (DEMO_TIENDA) return Promise.resolve(CATEGORIAS);
  return apiFetch('/tienda/categorias', PUBLICA)
    .then((categorias) => categorias.map((categoria) => ({ ...categoria, slug: String(categoria.id) })));
}

export async function listarProductosTienda() {
  if (DEMO_TIENDA) return PRODUCTOS;
  const productos = [];
  for (let pagina = 1; ; pagina += 1) {
    const { data, total } = await apiFetch(`/tienda/productos?pagina=${pagina}&limite=${LIMITE_PAGINA}`, PUBLICA);
    productos.push(...data);
    if (!data.length || productos.length >= total) return productos.map(adaptarProducto);
  }
}

export function obtenerProductoTienda(id) {
  return apiFetch(`/tienda/productos/${encodeURIComponent(id)}`, PUBLICA).then(adaptarProducto);
}

export function crearReserva(datos) {
  if (DEMO_TIENDA) return simular({ id: null }, 500);
  return apiFetch('/tienda/reservas', { ...PUBLICA, method: 'POST', body: datos });
}
