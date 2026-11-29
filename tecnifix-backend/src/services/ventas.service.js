// Reglas de negocio de ventas: valida cliente, comprobante y pago; calcula los montos
// con los precios de la base; y guarda la venta, su detalle, el pago, el descuento de
// stock y el kardex en una sola transacción. Reutiliza las funciones de inventario.

const ventasRepository = require('../repositories/ventas.repository');
const pagosRepository = require('../repositories/pagos.repository');
const clientesRepository = require('../repositories/clientes.repository');
const productosRepository = require('../repositories/productos.repository');
const inventarioRepository = require('../repositories/inventario.repository');
const inventarioService = require('./inventario.service');
const pagosService = require('./pagos.service');

const IGV = 1.18; // el precio de venta ya incluye el 18 % de IGV
const TOTAL_MAXIMO = 99999999.99; // NUMERIC(10, 2)

function errorHttp(status, mensaje) {
  const error = new Error(mensaje);
  error.status = status;
  return error;
}

// El vendedor solo ve sus propias ventas; el admin, todas.
const soloPropias = (usuario) => usuario?.rol === 'vendedor';

// Los filtros llegan ya validados; un filtro vacío ('') no se aplica.
async function listar({ pagina, limite, buscar, desde, hasta, estado }, usuario) {
  const desplazamiento = (pagina - 1) * limite;
  const { filas, total } = await ventasRepository.listar({
    vendedorId: soloPropias(usuario) ? usuario.id : null,
    buscar,
    desde,
    hasta,
    estado,
    limite,
    desplazamiento,
  });
  return { data: filas, total, pagina, limite };
}

// Una venta ajena responde igual que una que no existe.
async function obtenerPorId(id, usuario) {
  const venta = await ventasRepository.obtenerDetalle(id);
  if (!venta || (soloPropias(usuario) && venta.vendedor_id !== usuario.id)) {
    throw errorHttp(404, 'Venta no encontrada');
  }
  return venta;
}

// Calcula todo en céntimos para no arrastrar errores de decimales. El precio de venta
// incluye IGV; el de cada línea se muestra sin IGV (precio ÷ 1.18). El subtotal de la
// venta es la suma de las líneas, el total es lo que paga el cliente y el IGV es la
// diferencia, así que subtotal + igv = total siempre.
function calcularMontos(lineas) {
  let subtotal = 0;
  let total = 0;
  const detalle = lineas.map(({ producto_id, cantidad, precio_venta }) => {
    const precio = Math.round(precio_venta * 100);
    const unitario = Math.round(precio / IGV);
    subtotal += cantidad * unitario;
    total += cantidad * precio;
    return {
      producto_id,
      cantidad,
      precio_unitario: unitario / 100,
      subtotal: (cantidad * unitario) / 100,
    };
  });
  return { detalle, subtotal: subtotal / 100, igv: (total - subtotal) / 100, total: total / 100 };
}

async function validarCliente(cliente_id, tipo_comprobante) {
  const cliente = cliente_id == null ? undefined : await clientesRepository.obtenerPorId(cliente_id);
  if (cliente_id != null && !cliente) throw errorHttp(404, 'Cliente no encontrado');
  if (tipo_comprobante === 'factura' && cliente?.tipo_documento !== 'RUC') {
    throw errorHttp(400, 'La factura exige un cliente con RUC');
  }
}

// Recibe los datos ya validados (ver ventas.validator.js).
async function crear(datos, usuario) {
  const { cliente_id, tipo_comprobante, metodo_pago, referencia_pago, items } = datos;

  await validarCliente(cliente_id, tipo_comprobante);

  // La misma regla de POST /pagos/simular: un pago rechazado no guarda nada.
  if (!pagosService.evaluarPago({ metodo_pago, referencia_pago }).aprobado) {
    throw errorHttp(409, 'Pago rechazado');
  }

  // Los productos se procesan siempre ordenados por id para que dos ventas
  // simultáneas no se queden esperando una a la otra.
  const ordenados = [...items].sort((a, b) => a.producto_id - b.producto_id);

  const { ventaId } = await inventarioRepository.enTransaccion(async (client) => {
    const productos = await productosRepository.bloquearPorIds(
      client,
      ordenados.map((item) => item.producto_id)
    );
    const porId = new Map(productos.map((producto) => [producto.id, producto]));

    for (const { producto_id } of ordenados) {
      const producto = porId.get(producto_id);
      if (!producto) throw errorHttp(404, `Producto ${producto_id} no encontrado`);
      if (!producto.activo) throw errorHttp(409, `El producto ${producto.nombre} está desactivado`);
    }

    const montos = calcularMontos(
      ordenados.map(({ producto_id, cantidad }) => ({
        producto_id,
        cantidad,
        precio_venta: porId.get(producto_id).precio_venta,
      }))
    );
    if (montos.total > TOTAL_MAXIMO) throw errorHttp(400, 'El total de la venta es demasiado alto');

    // La serie se pide antes de descontar el stock: el kardex la usa como referencia.
    const serie_numero = await ventasRepository.siguienteNumero(client, tipo_comprobante);
    const id = await ventasRepository.insertar(client, {
      serie_numero,
      tipo_comprobante,
      cliente_id,
      vendedor_id: usuario.id,
      subtotal: montos.subtotal,
      igv: montos.igv,
      total: montos.total,
    });

    for (const linea of montos.detalle) {
      await ventasRepository.insertarDetalle(client, id, linea);
    }

    await pagosRepository.insertar(client, {
      venta_id: id,
      monto: montos.total,
      metodo: metodo_pago,
      // De la tarjeta solo se guardan los últimos 4 dígitos.
      referencia: referencia_pago ? referencia_pago.slice(-4) : null,
    });

    // Sin stock lanza el error 409 y se deshace toda la venta.
    for (const { producto_id, cantidad } of ordenados) {
      await inventarioService.registrarSalida(client, {
        producto_id,
        cantidad,
        referencia: `venta:${serie_numero}`,
        usuario_id: usuario.id,
      });
    }

    return { ventaId: id };
  });

  // Después del COMMIT y sin await: la respuesta no espera al servidor de correo.
  inventarioService.avisarStockBajo(
    ordenados.map(({ producto_id, cantidad }) => ({ producto_id, cantidad }))
  );

  return ventasRepository.obtenerDetalle(ventaId);
}

// Anula una venta (solo admin, ver ventas.routes.js): devuelve el stock de cada línea,
// marca la venta como anulada y su pago como anulado, todo en una transacción.
// El motivo es opcional. Recibe los datos ya validados.
async function anular(id, motivo, usuario) {
  await inventarioRepository.enTransaccion(async (client) => {
    const venta = await ventasRepository.bloquearPorId(client, id);
    if (!venta) throw errorHttp(404, 'Venta no encontrada');
    if (venta.estado === 'anulada') throw errorHttp(409, 'La venta ya está anulada');

    // Las líneas vienen ordenadas por producto: el mismo orden que usan las ventas.
    const referencia = `venta:${venta.serie_numero ?? venta.id}`;
    for (const { producto_id, cantidad } of await ventasRepository.lineasParaDevolver(client, id)) {
      await inventarioService.registrarDevolucion(client, {
        producto_id,
        cantidad,
        referencia,
        usuario_id: usuario.id,
      });
    }

    await ventasRepository.marcarAnulada(client, id, { motivo: motivo ?? null, usuario_id: usuario.id });
    await pagosRepository.anularPorVenta(client, id);
  });

  return ventasRepository.obtenerDetalle(id);
}

module.exports = { listar, obtenerPorId, crear, anular, calcularMontos };
