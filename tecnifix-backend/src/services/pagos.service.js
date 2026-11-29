// Reglas de negocio de pagos. Por ahora el cobro es simulado: no hay pasarela real,
// así que la decisión de aprobar o rechazar se toma aquí y no se guarda nada.
// Reglas: efectivo y yape siempre se aprueban; la tarjeta se rechaza solo con la
// referencia de prueba 4000000000000002.
//
// ventas.service usa evaluarPago para aplicar la misma regla al registrar una venta.

const TARJETA_RECHAZADA = '4000000000000002';

// Recibe los datos ya validados (ver pagos.validator.js).
function evaluarPago({ metodo_pago, referencia_pago }) {
  if (metodo_pago === 'tarjeta' && referencia_pago === TARJETA_RECHAZADA) {
    return { aprobado: false, mensaje: 'Tarjeta rechazada' };
  }
  return { aprobado: true, mensaje: 'Pago aprobado' };
}

module.exports = { evaluarPago, TARJETA_RECHAZADA };
