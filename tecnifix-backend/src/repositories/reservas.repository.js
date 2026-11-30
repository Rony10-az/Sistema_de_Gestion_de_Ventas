// Única capa que ejecuta SQL para "reservas" y "reserva_detalle".

const pool = require('../config/database');

const COLUMNAS = 'id, nombre, documento, telefono, estado, fecha';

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
     RETURNING id, estado, fecha`,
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

// De la reserva más reciente a la más antigua.
async function listar({ buscar, limite, desplazamiento }) {
  const valores = [patron(buscar)];
  const donde = 'WHERE (nombre ILIKE $1 OR documento ILIKE $1)';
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

module.exports = { productosPorIds, insertar, insertarDetalle, listar, listarDetalles };
