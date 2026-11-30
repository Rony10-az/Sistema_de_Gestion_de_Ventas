// Reglas de las reservas de la tienda: solo productos activos y con stock
// suficiente. Reservar no descuenta stock ni mueve el kardex.

const reservasRepository = require('../repositories/reservas.repository');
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

module.exports = { crear, listar };
