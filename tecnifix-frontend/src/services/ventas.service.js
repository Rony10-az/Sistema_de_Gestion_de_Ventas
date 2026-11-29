// Llamadas al dominio /ventas del backend (o a los datos de prueba si USAR_MOCKS).
// Rutas: GET /ventas?desde=&hasta=&estado=&buscar=&pagina=&limite= · GET /ventas/:id · POST /ventas
//        PATCH /ventas/:id/anular (cuerpo opcional { motivo })

import { apiFetch } from '../lib/fetcher';
import { USAR_MOCKS, simular, simularError, paginar } from '../lib/mock';
import { ventasMock } from '../mocks/ventas.mock';
import { clientesMock } from '../mocks/clientes.mock';
import { usuarioMock } from '../mocks/reportes.mock';
import { obtenerProducto } from './productos.service';
import { evaluarPago } from './pagos.service';
import { diaLima } from './fechas-lima';

const IGV = 1.18;
const redondear = (valor) => Math.round(valor * 100) / 100;

// Siguiente serie y correlativo, cada serie con su propia cuenta: B001-000015, F001-000006...
function siguienteSerie(tipo) {
  const prefijo = tipo === 'factura' ? 'F001' : 'B001';
  const ultimo = ventasMock
    .filter((v) => v.serie_numero.startsWith(prefijo))
    .reduce((maximo, v) => Math.max(maximo, Number(v.serie_numero.split('-')[1])), 0);
  return `${prefijo}-${String(ultimo + 1).padStart(6, '0')}`;
}

// Valida el cuerpo como el backend. Devuelve { campos } si hay errores de validación.
function validarVenta({ tipo_comprobante, metodo_pago, referencia_pago, items }) {
  const campos = {};
  if (!['boleta', 'factura'].includes(tipo_comprobante)) campos.tipo_comprobante = 'El comprobante debe ser boleta o factura';
  if (!Array.isArray(items) || items.length < 1 || items.length > 100) {
    campos.items = 'La venta debe tener de 1 a 100 productos';
  } else {
    items.forEach((it, i) => {
      if (!Number.isInteger(it.cantidad) || it.cantidad < 1 || it.cantidad > 1000000) {
        campos[`items.${i}.cantidad`] = 'La cantidad debe ser un entero de 1 a 1 000 000';
      }
    });
    if (new Set(items.map((it) => it.producto_id)).size !== items.length) campos.items = 'No se puede repetir un producto';
  }
  const pago = evaluarPago({ metodo_pago, referencia_pago });
  if (pago.campos) Object.assign(campos, pago.campos);
  return { campos, pago };
}

// POST /ventas. El mock calcula como el servidor: el cliente NO manda precios.
async function crearVentaMock({ cliente_id, tipo_comprobante, metodo_pago, referencia_pago, items }) {
  const usuario = usuarioMock(['admin', 'vendedor']);
  const { campos, pago } = validarVenta({ tipo_comprobante, metodo_pago, referencia_pago, items });
  if (Object.keys(campos).length) return simularError(400, 'Datos inválidos', campos);

  const cliente = cliente_id ? clientesMock.find((c) => c.id === Number(cliente_id)) : null;
  if (cliente_id && !cliente) return simularError(404, 'Cliente no encontrado');
  if (tipo_comprobante === 'factura') {
    if (!cliente) return simularError(400, 'Datos inválidos', { cliente_id: 'La factura requiere un cliente' });
    if (cliente.tipo_documento !== 'RUC') {
      return simularError(400, 'Datos inválidos', { cliente_id: 'La factura requiere un cliente con RUC' });
    }
  }

  let productos;
  try {
    productos = await Promise.all(items.map((it) => obtenerProducto(it.producto_id)));
  } catch (error) {
    return Promise.reject(error);
  }
  for (const [i, producto] of productos.entries()) {
    if (!producto.activo) return simularError(409, `Producto desactivado: ${producto.nombre}`);
    if (producto.stock < items[i].cantidad) return simularError(409, `Stock insuficiente para ${producto.nombre}`);
  }
  if (!pago.aprobado) return simularError(409, pago.mensaje);

  const lineas = items.map((it, i) => {
    const precio_unitario = redondear(productos[i].precio_venta / IGV);
    return {
      producto_id: productos[i].id,
      sku: productos[i].sku,
      nombre: productos[i].nombre,
      cantidad: it.cantidad,
      precio_unitario,
      subtotal: redondear(it.cantidad * precio_unitario),
      bruto: it.cantidad * productos[i].precio_venta,
    };
  });
  const total = redondear(lineas.reduce((suma, l) => suma + l.bruto, 0));
  const subtotal = redondear(lineas.reduce((suma, l) => suma + l.subtotal, 0));
  const venta = {
    id: Math.max(0, ...ventasMock.map((v) => v.id)) + 1,
    serie_numero: siguienteSerie(tipo_comprobante),
    tipo_comprobante,
    cliente_id: cliente?.id ?? null,
    cliente_nombre: cliente?.nombre ?? null,
    vendedor_id: usuario.id,
    vendedor_nombre: usuario.nombre,
    subtotal,
    igv: redondear(total - subtotal),
    total,
    estado: 'pagada',
    metodo_pago,
    fecha: new Date().toISOString(),
    motivo_anulacion: null,
    anulada_por: null,
    anulada_en: null,
    items: lineas.map(({ bruto, ...linea }) => linea),
  };
  ventasMock.unshift(venta);
  return simular(venta);
}

// Registra la venta: { cliente_id, tipo_comprobante, metodo_pago, referencia_pago, items: [{ producto_id, cantidad }] }.
// Solo se envían esos campos (sin precios: el servidor los calcula). Responde la venta completa.
export function crearVenta({ cliente_id, tipo_comprobante, metodo_pago, referencia_pago, items }) {
  const body = {
    ...(cliente_id ? { cliente_id } : {}),
    tipo_comprobante,
    metodo_pago,
    ...(metodo_pago === 'tarjeta' ? { referencia_pago } : {}),
    items: items.map(({ producto_id, cantidad }) => ({ producto_id, cantidad })),
  };
  if (USAR_MOCKS) return crearVentaMock(body);
  return apiFetch('/ventas', { method: 'POST', body });
}

// vendedor_id solo lo usa el mock para simular "el vendedor ve solo las suyas".
// Con la API real el backend filtra por el usuario del token.
export function listarVentas({ desde = '', hasta = '', estado = '', buscar = '', pagina = 1, limite = 10, vendedor_id = '' } = {}) {
  if (USAR_MOCKS) {
    // Como el backend: busca por serie y número, nombre o documento del cliente (hasta 60 caracteres).
    const texto = buscar.trim().length <= 60 ? buscar.trim().toLowerCase() : '';
    const documentoDe = (v) => clientesMock.find((c) => c.id === v.cliente_id)?.documento ?? '';
    const lista = ventasMock
      .filter((v) => !desde || diaLima(v.fecha) >= desde)
      .filter((v) => !hasta || diaLima(v.fecha) <= hasta)
      .filter((v) => !estado || v.estado === estado)
      .filter((v) => !vendedor_id || v.vendedor_id === Number(vendedor_id))
      .filter(
        (v) =>
          !texto ||
          [v.serie_numero, v.cliente_nombre, documentoDe(v)].some((campo) => String(campo ?? '').toLowerCase().includes(texto)),
      )
      .sort((a, b) => b.fecha.localeCompare(a.fecha));
    return simular(paginar(lista, { pagina, limite }));
  }
  const filtros = { desde, hasta, estado, buscar };
  const params = new URLSearchParams({ pagina, limite });
  Object.entries(filtros).forEach(([clave, valor]) => {
    if (valor) params.set(clave, valor);
  });
  return apiFetch(`/ventas?${params}`);
}

export function obtenerVenta(id) {
  if (USAR_MOCKS) {
    const venta = ventasMock.find((v) => v.id === Number(id));
    return venta ? simular(venta) : simularError(404, 'Venta no encontrada');
  }
  return apiFetch(`/ventas/${id}`);
}

// motivo es opcional: si se escribe, debe tener de 5 a 200 caracteres. Sin motivo no se envía cuerpo.
export function anularVenta(id, motivo = '') {
  const texto = String(motivo ?? '').trim();
  if (USAR_MOCKS) {
    let usuario;
    try {
      usuario = usuarioMock(['admin']);
    } catch (error) {
      return Promise.reject(error);
    }
    const venta = ventasMock.find((v) => v.id === Number(id));
    if (!venta) return simularError(404, 'Venta no encontrada');
    if (texto && (texto.length < 5 || texto.length > 200)) {
      return simularError(400, 'Datos inválidos', { motivo: 'El motivo debe tener de 5 a 200 caracteres' });
    }
    if (venta.estado === 'anulada') return simularError(409, 'La venta ya está anulada');
    Object.assign(venta, {
      estado: 'anulada',
      motivo_anulacion: texto || null,
      anulada_por: usuario.id,
      anulada_en: new Date().toISOString(),
    });
    return simular(venta);
  }
  return apiFetch(`/ventas/${id}/anular`, { method: 'PATCH', ...(texto ? { body: { motivo: texto } } : {}) });
}
