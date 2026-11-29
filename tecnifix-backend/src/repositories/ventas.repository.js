// Única capa que ejecuta SQL para "ventas" y "venta_detalle".
// Las funciones que reciben "client" corren dentro de la transacción de la venta
// (ver ventas.service.crear); las demás usan el pool.

const pool = require('../config/database');

// Los NUMERIC se convierten a float8 para que la API responda números y no texto.
// El pago es uno por venta (ver pagos.repository.insertar).
const SELECCION = `
  SELECT v.id, v.serie_numero, v.tipo_comprobante,
         v.cliente_id, c.nombre AS cliente_nombre,
         v.vendedor_id, u.nombre AS vendedor_nombre,
         v.subtotal::float8 AS subtotal, v.igv::float8 AS igv, v.total::float8 AS total,
         v.estado, p.metodo AS metodo_pago, v.fecha,
         v.motivo_anulacion, v.anulada_por, v.anulada_en
  FROM ventas v
  LEFT JOIN clientes c ON c.id = v.cliente_id
  LEFT JOIN usuarios u ON u.id = v.vendedor_id
  LEFT JOIN pagos p ON p.venta_id = v.id`;

// Los caracteres % y _ son comodines en ILIKE: se escapan para buscarlos tal cual.
const patron = (texto) => `%${texto.replace(/[\\%_]/g, '\\$&')}%`;

// Las fechas son días de Lima (UTC-5): "desde" empieza a las 00:00 de ese día y "hasta"
// incluye el día completo. Los valores siempre viajan como parámetros.
const ZONA = "'America/Lima'";

// Arma el WHERE según los filtros. Un filtro vacío ('' o null) no se aplica.
function condiciones({ vendedorId, buscar, desde, hasta, estado }) {
  const valores = [];
  const partes = [];
  const agregar = (valor, plantilla) => {
    valores.push(valor);
    // "$$" en la plantilla es la posición del parámetro recién agregado.
    partes.push(plantilla.replaceAll('$$', () => `$${valores.length}`));
  };

  if (vendedorId != null) agregar(vendedorId, 'v.vendedor_id = $$');
  if (estado) agregar(estado, 'v.estado = $$');
  if (desde) agregar(desde, `v.fecha >= ($$::date::timestamp AT TIME ZONE ${ZONA})`);
  if (hasta) agregar(hasta, `v.fecha < (($$::date + 1)::timestamp AT TIME ZONE ${ZONA})`);
  if (buscar) {
    agregar(
      patron(buscar),
      '(v.serie_numero ILIKE $$ OR c.nombre ILIKE $$ OR c.documento ILIKE $$)'
    );
  }

  return { donde: partes.length ? `WHERE ${partes.join(' AND ')}` : '', valores };
}

// Historial, de la venta más reciente a la más antigua. vendedorId = null trae las
// ventas de todos los vendedores.
async function listar({ limite, desplazamiento, ...filtros }) {
  const { donde, valores } = condiciones(filtros);
  const n = valores.length;
  const [filas, conteo] = await Promise.all([
    pool.query(
      `${SELECCION} ${donde} ORDER BY v.fecha DESC, v.id DESC LIMIT $${n + 1} OFFSET $${n + 2}`,
      [...valores, limite, desplazamiento]
    ),
    pool.query(
      `SELECT COUNT(*)::int AS total
       FROM ventas v
       LEFT JOIN clientes c ON c.id = v.cliente_id ${donde}`,
      valores
    ),
  ]);
  return { filas: filas.rows, total: conteo.rows[0].total };
}

// La venta con sus líneas (nombre y SKU del producto).
async function obtenerDetalle(id) {
  const [venta, items] = await Promise.all([
    pool.query(`${SELECCION} WHERE v.id = $1`, [id]),
    pool.query(
      `SELECT d.producto_id, pr.sku, pr.nombre, d.cantidad,
              d.precio_unitario::float8 AS precio_unitario, d.subtotal::float8 AS subtotal
       FROM venta_detalle d
       JOIN productos pr ON pr.id = d.producto_id
       WHERE d.venta_id = $1
       ORDER BY d.id`,
      [id]
    ),
  ]);
  if (!venta.rows[0]) return undefined;
  return { ...venta.rows[0], items: items.rows };
}

// Avanza el correlativo de la serie del comprobante y devuelve, por ejemplo,
// "B001-000142". El UPDATE bloquea la fila hasta el COMMIT: dos ventas no reciben
// el mismo número y, si la venta falla, el número no se pierde.
async function siguienteNumero(client, tipo_comprobante) {
  const { rows } = await client.query(
    `UPDATE series_comprobante SET ultimo_numero = ultimo_numero + 1
     WHERE tipo_comprobante = $1 RETURNING serie, ultimo_numero`,
    [tipo_comprobante]
  );
  if (!rows[0]) {
    const error = new Error(`No hay una serie configurada para la ${tipo_comprobante}`);
    error.status = 500;
    throw error;
  }
  const { serie, ultimo_numero } = rows[0];
  return `${serie}-${String(ultimo_numero).padStart(6, '0')}`;
}

async function insertar(
  client,
  { serie_numero, tipo_comprobante, cliente_id, vendedor_id, subtotal, igv, total }
) {
  const { rows } = await client.query(
    `INSERT INTO ventas
       (serie_numero, tipo_comprobante, cliente_id, vendedor_id, subtotal, igv, total, estado)
     VALUES ($1, $2, $3, $4, $5, $6, $7, 'pagada') RETURNING id`,
    [serie_numero, tipo_comprobante, cliente_id, vendedor_id, subtotal, igv, total]
  );
  return rows[0].id;
}

async function insertarDetalle(client, ventaId, { producto_id, cantidad, precio_unitario, subtotal }) {
  await client.query(
    `INSERT INTO venta_detalle (venta_id, producto_id, cantidad, precio_unitario, subtotal)
     VALUES ($1, $2, $3, $4, $5)`,
    [ventaId, producto_id, cantidad, precio_unitario, subtotal]
  );
}

// ---- Anulación. Todas usan la transacción de quien llama (client). ----

// Bloquea la fila hasta el COMMIT: dos anulaciones a la vez no devuelven el stock dos veces.
async function bloquearPorId(client, id) {
  const { rows } = await client.query(
    'SELECT id, serie_numero, estado FROM ventas WHERE id = $1 FOR UPDATE',
    [id]
  );
  return rows[0];
}

// Las líneas a devolver, ordenadas por producto para que dos anulaciones simultáneas
// no se queden esperando una a la otra.
async function lineasParaDevolver(client, ventaId) {
  const { rows } = await client.query(
    'SELECT producto_id, cantidad FROM venta_detalle WHERE venta_id = $1 ORDER BY producto_id',
    [ventaId]
  );
  return rows;
}

async function marcarAnulada(client, id, { motivo, usuario_id }) {
  await client.query(
    `UPDATE ventas
     SET estado = 'anulada', motivo_anulacion = $2, anulada_por = $3, anulada_en = NOW()
     WHERE id = $1`,
    [id, motivo, usuario_id]
  );
}

module.exports = {
  listar,
  obtenerDetalle,
  siguienteNumero,
  insertar,
  insertarDetalle,
  bloquearPorId,
  lineasParaDevolver,
  marcarAnulada,
};
