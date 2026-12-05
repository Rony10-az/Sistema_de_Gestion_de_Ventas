// Única capa que ejecuta SQL para "reservas" y "reserva_detalle".

const pool = require('../config/database');

// El código que ve la gente (R-000012) se calcula con el id: no se guarda otra columna.
const CODIGO = "'R-' || LPAD(id::text, 6, '0')";
const COLUMNAS = `id, ${CODIGO} AS codigo, nombre, documento, telefono, estado, fecha, cliente_id`;

// Los caracteres % y _ son comodines en ILIKE: se escapan para buscarlos tal cual.
const patron = (texto) => `%${texto.replace(/[\\%_]/g, '\\$&')}%`;

// Nombre, stock y estado actuales de los productos pedidos.
async function productosPorIds(ids) {
  const { rows } = await pool.query(
    'SELECT id, nombre, stock, activo FROM productos WHERE id = ANY($1::int[])',
    [ids]
  );
  return rows;
}

// Se llaman dentro de la misma transacción (client).
async function insertar(client, { nombre, documento, telefono }) {
  const { rows } = await client.query(
    `INSERT INTO reservas (nombre, documento, telefono) VALUES ($1, $2, $3)
     RETURNING id, ${CODIGO} AS codigo, estado, fecha`,
    [nombre, documento, telefono]
  );
  return rows[0];
}

async function insertarDetalle(client, reservaId, { producto_id, cantidad }) {
  await client.query(
    'INSERT INTO reserva_detalle (reserva_id, producto_id, cantidad) VALUES ($1, $2, $3)',
    [reservaId, producto_id, cantidad]
  );
}

// De la reserva más reciente a la más antigua. Se busca por nombre, documento o código.
async function listar({ buscar, limite, desplazamiento }) {
  const valores = [patron(buscar)];
  const donde = `WHERE (nombre ILIKE $1 OR documento ILIKE $1 OR (${CODIGO}) ILIKE $1)`;
  const [filas, conteo] = await Promise.all([
    pool.query(
      `SELECT ${COLUMNAS} FROM reservas ${donde}
       ORDER BY fecha DESC, id DESC LIMIT $2 OFFSET $3`,
      [...valores, limite, desplazamiento]
    ),
    pool.query(`SELECT COUNT(*)::int AS total FROM reservas ${donde}`, valores),
  ]);
  return { filas: filas.rows, total: conteo.rows[0].total };
}

// Las líneas de varias reservas en una sola consulta.
async function listarDetalles(reservaIds) {
  const { rows } = await pool.query(
    `SELECT d.reserva_id, d.producto_id, p.sku, p.nombre, d.cantidad,
            p.precio_venta::float8 AS precio_venta
     FROM reserva_detalle d
     JOIN productos p ON p.id = d.producto_id
     WHERE d.reserva_id = ANY($1::int[]) ORDER BY d.id`,
    [reservaIds]
  );
  return rows;
}

// Una sola sentencia: solo cambia si la reserva sigue pendiente, así dos personas
// no pueden cerrarla a la vez. No toca el stock ni el kardex.
// Se llama dentro de la transacción de cambiarEstado (client).
async function cambiarEstado(client, id, estado) {
  const { rows } = await client.query(
    `UPDATE reservas SET estado = $2 WHERE id = $1 AND estado = 'pendiente'
     RETURNING ${COLUMNAS}`,
    [id, estado]
  );
  return rows[0];
}

async function vincularCliente(client, id, clienteId) {
  const { rows } = await client.query(
    `UPDATE reservas SET cliente_id = $2 WHERE id = $1 RETURNING ${COLUMNAS}`,
    [id, clienteId]
  );
  return rows[0];
}

async function obtenerPorId(id) {
  const { rows } = await pool.query(`SELECT ${COLUMNAS} FROM reservas WHERE id = $1`, [id]);
  return rows[0];
}

module.exports = {
  productosPorIds,
  insertar,
  insertarDetalle,
  listar,
  listarDetalles,
  cambiarEstado,
  vincularCliente,
  obtenerPorId,
};
