// Única capa que ejecuta SQL para "ventas" y "venta_detalle".
// Las funciones que reciben "client" corren dentro de la transacción de la venta
// (ver ventas.service.crear); las demás usan el pool.

const pool = require('../config/database');

// Con vendedorId devuelve solo las ventas de ese usuario.
async function obtenerTodas({ vendedorId } = {}) {
  const { rows } = await pool.query(
    'SELECT * FROM ventas WHERE $1::int IS NULL OR vendedor_id = $1 ORDER BY id DESC',
    [vendedorId ?? null]
  );
  return rows;
}

async function obtenerPorId(id) {
  const { rows } = await pool.query('SELECT * FROM ventas WHERE id = $1', [id]);
  return rows[0];
}

// La venta con los nombres del cliente y del vendedor, el método de pago y sus líneas.
// Los NUMERIC se convierten a float8 para que la API responda números y no texto.
async function obtenerDetalle(id) {
  const [venta, items] = await Promise.all([
    pool.query(
      `SELECT v.id, v.serie_numero, v.tipo_comprobante,
              v.cliente_id, c.nombre AS cliente_nombre,
              v.vendedor_id, u.nombre AS vendedor_nombre,
              v.subtotal::float8 AS subtotal, v.igv::float8 AS igv, v.total::float8 AS total,
              v.estado, p.metodo AS metodo_pago, v.fecha,
              v.motivo_anulacion, v.anulada_por, v.anulada_en
       FROM ventas v
       LEFT JOIN clientes c ON c.id = v.cliente_id
       LEFT JOIN usuarios u ON u.id = v.vendedor_id
       LEFT JOIN pagos p ON p.venta_id = v.id
       WHERE v.id = $1`,
      [id]
    ),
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

module.exports = {
  obtenerTodas,
  obtenerPorId,
  obtenerDetalle,
  siguienteNumero,
  insertar,
  insertarDetalle,
};
