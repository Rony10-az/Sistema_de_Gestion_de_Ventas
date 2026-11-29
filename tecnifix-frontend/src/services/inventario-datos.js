import { ApiError } from '../lib/fetcher';
import { simular } from '../lib/mock';
import { usuariosDePrueba } from '../mocks/auth.mock';
import { categoriasMock } from '../mocks/categorias.mock';
import { comprasMock } from '../mocks/compras.mock';
import { productosMock, movimientosMock } from '../mocks/productos.mock';
import { proveedoresMock } from '../mocks/proveedores.mock';

const CLAVE = 'tecnifix:inventario:v1';
const datosIniciales = {
  categorias: categoriasMock, proveedores: proveedoresMock, productos: productosMock,
  compras: comprasMock, movimientos: movimientosMock,
};

export function inventarioMock(operacion, { guardar = false, roles, token } = {}) {
  try {
    const sesion = token ?? localStorage.getItem('token');
    const usuario = usuariosDePrueba.find((u) => sesion === `mock.${u.rol}.${u.id}`);
    if (!usuario) throw new ApiError(401, 'Inicia sesión para consultar el inventario');
    if (roles && !roles.includes(usuario.rol)) throw new ApiError(403, 'Tu rol no tiene permiso para esta acción');
    const almacenado = localStorage.getItem(CLAVE);
    const datos = almacenado ? JSON.parse(almacenado) : structuredClone(datosIniciales);
    const resultado = operacion(datos, usuario);
    if (guardar) localStorage.setItem(CLAVE, JSON.stringify(datos));
    return simular(resultado);
  } catch (error) {
    return Promise.reject(error);
  }
}

export const ROLES_INVENTARIO = ['admin', 'almacenero'];

export function siguienteId(lista) {
  return lista.reduce((maximo, fila) => Math.max(maximo, fila.id), 0) + 1;
}

export function buscarPorId(lista, id, mensaje) {
  const fila = lista.find((item) => item.id === Number(id));
  if (!fila) throw new ApiError(404, mensaje);
  return fila;
}

export function parametrosListado({ buscar = '', pagina = 1, limite = 10, ...filtros } = {}) {
  const params = new URLSearchParams({ pagina, limite });
  if (buscar.trim() && buscar.trim().length <= 60) params.set('buscar', buscar.trim());
  for (const [campo, valor] of Object.entries(filtros)) {
    if (valor) params.set(campo, valor);
  }
  return params;
}

export function ordenarPor(lista, campo) {
  return [...lista].sort((a, b) => a[campo].localeCompare(b[campo], 'es') || a.id - b.id);
}
