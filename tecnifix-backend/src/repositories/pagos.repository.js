// Única capa que ejecuta SQL para la tabla "pagos".

// Se llama dentro de la transacción de la venta (client). El pago nace aprobado:
// un pago rechazado no llega a guardarse porque la venta tampoco se registra.
// "referencia" guarda, con tarjeta, solo los últimos 4 dígitos.
async function insertar(client, { venta_id, monto, metodo, referencia = null }) {
  await client.query(
    'INSERT INTO pagos (venta_id, monto, metodo, referencia) VALUES ($1, $2, $3, $4)',
    [venta_id, monto, metodo, referencia]
  );
}

// Al anular la venta, su pago pasa a 'anulado'. Dentro de la transacción de la anulación.
async function anularPorVenta(client, ventaId) {
  await client.query("UPDATE pagos SET estado = 'anulado' WHERE venta_id = $1", [ventaId]);
}

module.exports = { insertar, anularPorVenta };
