// Reglas de las reservas de la tienda: solo productos activos y con stock
// suficiente. Reservar no descuenta stock ni mueve el kardex.

const reservasRepository = require('../repositories/reservas.repository');
const clientesRepository = require('../repositories/clientes.repository');
const { enTransaccion } = require('../repositories/inventario.repository');

function errorHttp(status, mensaje, campos) {
  const error = new Error(mensaje);
  error.status = status;
  error.campos = campos;
  return error;
}

async function crear({ items, ...datos }) {
  const encontrados = await reservasRepository.productosPorIds(items.map((i) => i.producto_id));
  const productos = new Map(encontrados.map((p) => [p.id, p]));

  const lineas = items.map(({ producto_id, cantidad }, indice) => {
    const producto = productos.get(producto_id);
    // Un producto desactivado responde igual que uno que no existe.
    if (!producto?.activo) {
      throw errorHttp(400, 'Datos inválidos', {
        [`items.${indice}.producto_id`]: 'El producto no está disponible',
      });
    }
    if (cantidad > producto.stock) {
      throw errorHttp(409, `Stock insuficiente para ${producto.nombre}`);
    }
    return { producto_id, nombre: producto.nombre, cantidad };
  });

  const reserva = await enTransaccion(async (client) => {
    const creada = await reservasRepository.insertar(client, datos);
    for (const linea of lineas) {
      await reservasRepository.insertarDetalle(client, creada.id, linea);
    }
    return creada;
  });

  // La ruta es pública: la respuesta no repite los datos personales.
  return { ...reserva, items: lineas };
}

async function listar({ pagina, limite, buscar }) {
  const { filas, total } = await reservasRepository.listar({
    buscar,
    limite,
    desplazamiento: (pagina - 1) * limite,
  });
  const detalles = filas.length
    ? await reservasRepository.listarDetalles(filas.map((r) => r.id))
    : [];
  const data = filas.map((reserva) => ({
    ...reserva,
    items: detalles
      .filter((d) => d.reserva_id === reserva.id)
      .map(({ reserva_id, ...linea }) => linea),
  }));
  return { data, total, pagina, limite };
}

// El documento de 8 dígitos es un DNI y el de 11, un RUC (así lo valida la reserva).
const tipoDocumento = (documento) => (documento.length === 11 ? 'RUC' : 'DNI');

// Una reserva pendiente pasa a atendida o cancelada; después ya no cambia.
// Al atenderla, quien reservó queda como cliente (o se reutiliza el que ya tiene ese
// documento) y la reserva guarda su cliente_id. Cancelar no crea ningún cliente.
// El stock no se mueve aquí: se descuenta al cobrar la venta en caja.
async function cambiarEstado(id, estado) {
  const actualizada = await enTransaccion(async (client) => {
    const cerrada = await reservasRepository.cambiarEstado(client, id, estado);
    if (!cerrada || estado !== 'atendida') return cerrada;
    const clienteId = await clientesRepository.asegurarPorDocumento(client, {
      tipo_documento: tipoDocumento(cerrada.documento),
      documento: cerrada.documento,
      nombre: cerrada.nombre,
      telefono: cerrada.telefono,
    });
    return reservasRepository.vincularCliente(client, id, clienteId);
  });
  if (!actualizada) {
    const existente = await reservasRepository.obtenerPorId(id);
    if (!existente) throw errorHttp(404, 'Reserva no encontrada');
    throw errorHttp(409, `La reserva ya está ${existente.estado}`);
  }
  const detalles = await reservasRepository.listarDetalles([id]);
  return {
    ...actualizada,
    items: detalles.map(({ reserva_id, ...linea }) => linea),
  };
}

module.exports = { crear, listar, cambiarEstado };
