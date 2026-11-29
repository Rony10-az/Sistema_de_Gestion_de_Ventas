// Datos de prueba del módulo Reportes (NEXT_PUBLIC_USE_MOCKS=true).
// No hay datos propios: todo se calcula a partir de ventasMock, con la misma forma
// y las mismas reglas que docs/API.md (solo ventas pagadas, días de Lima, rango máximo 366 días).

import { ApiError } from '../lib/fetcher';
import { usuariosDePrueba } from './auth.mock';
import { ventasMock } from './ventas.mock';
import { diaLima, diasEntre, esDiaValido, hoyLima, sumarDias } from '../services/fechas-lima';

const redondear = (valor) => Math.round(valor * 100) / 100;

// Usuario de la sesión de prueba (el token es "mock.<rol>.<id>"). Sin sesión → 401.
export function usuarioMock(rolesPermitidos) {
  let token = null;
  try {
    token = window.localStorage.getItem('token');
  } catch {
    token = null;
  }
  const usuario = usuariosDePrueba.find((u) => token === `mock.${u.rol}.${u.id}`);
  if (!usuario) throw new ApiError(401, 'Inicia sesión para continuar');
  if (rolesPermitidos && !rolesPermitidos.includes(usuario.rol)) {
    throw new ApiError(403, 'Tu rol no tiene permiso para esta acción');
  }
  return usuario;
}

// Resuelve el rango como el backend: sin nada, últimos 30 días hasta hoy;
// solo desde → hasta hoy; solo hasta → 30 días que terminan ahí; fechas mal escritas se ignoran.
function resolverRango({ desde, hasta }) {
  let inicio = esDiaValido(desde) ? desde : '';
  let fin = esDiaValido(hasta) ? hasta : '';
  if (!fin) fin = hoyLima();
  if (!inicio) inicio = sumarDias(fin, -29);
  if (inicio > fin) throw new ApiError(400, 'La fecha "desde" no puede ser posterior a "hasta"');
  if (diasEntre(inicio, fin) + 1 > 366) throw new ApiError(400, 'El rango no puede pasar de 366 días');
  return { desde: inicio, hasta: fin };
}

function ventasPagadas({ desde, hasta }, vendedor_id) {
  return ventasMock.filter((v) => {
    const dia = diaLima(v.fecha);
    return v.estado === 'pagada' && dia >= desde && dia <= hasta && (!vendedor_id || v.vendedor_id === vendedor_id);
  });
}

// GET /reportes/resumen (admin: todas las ventas; vendedor: solo las suyas)
export function resumenMock(filtros) {
  const usuario = usuarioMock(['admin', 'vendedor']);
  const rango = resolverRango(filtros);
  const ventas = ventasPagadas(rango, usuario.rol === 'vendedor' ? usuario.id : null);

  const total_vendido = redondear(ventas.reduce((suma, v) => suma + v.total, 0));
  const numero_ventas = ventas.length;

  const ventas_por_dia = [];
  for (let dia = rango.desde; dia <= rango.hasta; dia = sumarDias(dia, 1)) {
    const delDia = ventas.filter((v) => diaLima(v.fecha) === dia);
    ventas_por_dia.push({
      periodo: dia,
      cantidad: delDia.length,
      total: redondear(delDia.reduce((suma, v) => suma + v.total, 0)),
    });
  }

  const porVendedor = new Map();
  ventas.forEach((v) => {
    const fila = porVendedor.get(v.vendedor_id) ?? {
      vendedor_id: v.vendedor_id, vendedor_nombre: v.vendedor_nombre, cantidad: 0, total: 0,
    };
    fila.cantidad += 1;
    fila.total = redondear(fila.total + v.total);
    porVendedor.set(v.vendedor_id, fila);
  });

  return {
    ...rango,
    total_vendido,
    numero_ventas,
    ticket_promedio: numero_ventas ? redondear(total_vendido / numero_ventas) : 0,
    ventas_por_dia,
    ventas_por_vendedor: [...porVendedor.values()].sort((a, b) => b.total - a.total),
  };
}

// GET /reportes/productos-mas-vendidos (solo admin). Arreglo simple.
export function masVendidosMock({ limite = 5, ...filtros }) {
  usuarioMock(['admin']);
  const rango = resolverRango(filtros);
  const tope = Number.isInteger(Number(limite)) && Number(limite) >= 1 && Number(limite) <= 100 ? Number(limite) : 5;

  const productos = new Map();
  ventasPagadas(rango).forEach((v) => {
    v.items.forEach((item) => {
      const fila = productos.get(item.producto_id) ?? {
        producto_id: item.producto_id, sku: item.sku, nombre: item.nombre, unidades: 0, subtotal: 0,
      };
      fila.unidades += item.cantidad;
      fila.subtotal = redondear(fila.subtotal + item.subtotal);
      productos.set(item.producto_id, fila);
    });
  });

  return [...productos.values()].sort((a, b) => b.unidades - a.unidades || b.subtotal - a.subtotal).slice(0, tope);
}
