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

// Datos de vitrina que la base no guarda (etiqueta, calificación, precio anterior, lema y
// para qué sirve). Son de muestra y se enlazan con el producto real por su SKU.
const VITRINA = new Map(PRODUCTOS.map((producto) => [producto.sku, producto]));

// La descripción puede traer al final "Ficha técnica: Clave: valor · Clave: valor."
export function separarFicha(descripcion = '') {
  const [texto, resto] = descripcion.split(/\s*Ficha técnica:\s*/);
  const ficha = [];
  for (const parte of (resto ?? '').replace(/\.\s*$/, '').split(' · ').filter(Boolean)) {
    const corte = parte.indexOf(': ');
    if (corte > 0) ficha.push([parte.slice(0, corte), parte.slice(corte + 2)]);
    else if (ficha.length) ficha[ficha.length - 1][1] += ` · ${parte}`;
  }
  return { texto: texto.trim(), ficha };
}

export function adaptarProducto(producto) {
  const { texto, ficha } = separarFicha(producto.descripcion ?? '');
  const vitrina = VITRINA.get(producto.sku);
  return {
    ...producto,
    slug: String(producto.id),
    imagenes: [producto.imagen_url || FOTO_GENERICA],
    descripcion: texto,
    resumen: vitrina?.resumen ?? texto.split(/(?<=\.)\s/)[0] ?? '',
    ficha,
    para: vitrina?.para ?? [],
    etiqueta: vitrina?.etiqueta ?? null,
    calificacion: vitrina?.calificacion,
    resenas: vitrina?.resenas,
    precio_anterior: vitrina?.precio_anterior > producto.precio_venta ? vitrina.precio_anterior : null,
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
