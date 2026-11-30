// SQL del catálogo público. Las columnas se escriben una a una a propósito: aquí
// nunca deben salir precio_compra ni datos internos.

const pool = require('../config/database');

const COLUMNAS = `id, sku, nombre, descripcion, categoria_id,
  precio_venta::float8 AS precio_venta, stock, stock_minimo,
  marca, codigo_fabricante, gtin, imagen_url`;

// Los caracteres % y _ son comodines en ILIKE: se escapan para buscarlos tal cual.
const patron = (texto) => `%${texto.replace(/[\\%_]/g, '\\$&')}%`;

async function listarCategorias() {
  const { rows } = await pool.query('SELECT id, nombre FROM categorias ORDER BY nombre, id');
  return rows;
}

async function listarProductos({ buscar, categoria, limite, desplazamiento }) {
  const valores = [patron(buscar), categoria ?? null];
  const donde = `WHERE activo AND (nombre ILIKE $1 OR sku ILIKE $1)
    AND ($2::int IS NULL OR categoria_id = $2::int)`;
  const [filas, conteo] = await Promise.all([
    pool.query(
      `SELECT ${COLUMNAS} FROM productos ${donde} ORDER BY nombre, id LIMIT $3 OFFSET $4`,
      [...valores, limite, desplazamiento]
    ),
    pool.query(`SELECT COUNT(*)::int AS total FROM productos ${donde}`, valores),
  ]);
  return { filas: filas.rows, total: conteo.rows[0].total };
}

async function obtenerProducto(id) {
  const { rows } = await pool.query(
    `SELECT ${COLUMNAS} FROM productos WHERE id = $1 AND activo`,
    [id]
  );
  return rows[0];
}

module.exports = { listarCategorias, listarProductos, obtenerProducto };
