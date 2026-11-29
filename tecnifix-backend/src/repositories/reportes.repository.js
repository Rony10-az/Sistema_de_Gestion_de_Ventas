// Única capa que ejecuta SQL para los reportes de ventas. Solo lee: no cambia nada.
// Cuentan únicamente las ventas pagadas, y las fechas son días de Lima (UTC-5).
// Los NUMERIC se convierten a float8 para que la API responda números y no texto.
// vendedorId = null trae los datos de todos los vendedores.

const pool = require('../config/database');

const ZONA = "'America/Lima'";

// Ventas pagadas entre $1 y $2 (días de Lima, ambos incluidos), opcionalmente de un vendedor ($3).
const EN_RANGO = `v.estado = 'pagada'
  AND v.fecha >= ($1::date::timestamp AT TIME ZONE ${ZONA})
  AND v.fecha < (($2::date + 1)::timestamp AT TIME ZONE ${ZONA})
  AND ($3::int IS NULL OR v.vendedor_id = $3::int)`;

// Una fila por cada día del rango, también los que no tuvieron ventas.
async function ventasPorDia({ desde, hasta, vendedorId }) {
  const { rows } = await pool.query(
    `SELECT to_char(d.dia, 'YYYY-MM-DD') AS periodo,
            COUNT(v.id)::int AS cantidad,
            COALESCE(SUM(v.total), 0)::float8 AS total
     FROM generate_series($1::date::timestamp, $2::date::timestamp, interval '1 day') AS d(dia)
     LEFT JOIN ventas v
            ON (v.fecha AT TIME ZONE ${ZONA})::date = d.dia::date
           AND ${EN_RANGO}
     GROUP BY d.dia
     ORDER BY d.dia`,
    [desde, hasta, vendedorId]
  );
  return rows;
}

async function ventasPorVendedor({ desde, hasta, vendedorId }) {
  const { rows } = await pool.query(
    `SELECT v.vendedor_id, u.nombre AS vendedor_nombre,
            COUNT(*)::int AS cantidad, SUM(v.total)::float8 AS total
     FROM ventas v
     LEFT JOIN usuarios u ON u.id = v.vendedor_id
     WHERE ${EN_RANGO}
     GROUP BY v.vendedor_id, u.nombre
     ORDER BY SUM(v.total) DESC, v.vendedor_id`,
    [desde, hasta, vendedorId]
  );
  return rows;
}

// "subtotal" es el importe sin IGV: la suma de los subtotales de las líneas.
async function productosMasVendidos({ desde, hasta, vendedorId = null, limite }) {
  const { rows } = await pool.query(
    `SELECT d.producto_id, p.sku, p.nombre,
            SUM(d.cantidad)::float8 AS unidades, SUM(d.subtotal)::float8 AS subtotal
     FROM venta_detalle d
     JOIN ventas v ON v.id = d.venta_id
     JOIN productos p ON p.id = d.producto_id
     WHERE ${EN_RANGO}
     GROUP BY d.producto_id, p.sku, p.nombre
     ORDER BY SUM(d.cantidad) DESC, SUM(d.subtotal) DESC, d.producto_id
     LIMIT $4`,
    [desde, hasta, vendedorId, limite]
  );
  return rows;
}

module.exports = { ventasPorDia, ventasPorVendedor, productosMasVendidos };
