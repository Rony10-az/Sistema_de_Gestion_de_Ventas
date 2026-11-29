// Llamadas al dominio /pagos del backend (o a los datos de prueba si USAR_MOCKS).
// Ruta: POST /pagos/simular → { aprobado, mensaje }. No guarda nada ni toca el stock.
// Un pago rechazado NO es un error de la API: llega con aprobado: false.

import { apiFetch } from '../lib/fetcher';
import { USAR_MOCKS, simular, simularError } from '../lib/mock';

export const METODOS_PAGO = ['efectivo', 'tarjeta', 'yape'];
export const TARJETA_RECHAZADA = '4000000000000002';

// Regla del contrato, igual en el mock de pagos y en el de ventas.
// Devuelve { error, campos } si los datos son inválidos; si no, { aprobado, mensaje }.
export function evaluarPago({ metodo_pago, referencia_pago } = {}) {
  if (!METODOS_PAGO.includes(metodo_pago)) {
    return { error: 'Datos inválidos', campos: { metodo_pago: 'El método de pago debe ser efectivo, tarjeta o yape' } };
  }
  if (metodo_pago === 'tarjeta') {
    if (!/^\d{13,19}$/.test(String(referencia_pago ?? ''))) {
      return { error: 'Datos inválidos', campos: { referencia_pago: 'La referencia debe tener de 13 a 19 dígitos' } };
    }
    if (referencia_pago === TARJETA_RECHAZADA) return { aprobado: false, mensaje: 'Tarjeta rechazada' };
  }
  return { aprobado: true, mensaje: 'Pago aprobado' };
}

export function simularPago({ metodo_pago, referencia_pago } = {}) {
  if (USAR_MOCKS) {
    const resultado = evaluarPago({ metodo_pago, referencia_pago });
    return resultado.error ? simularError(400, resultado.error, resultado.campos) : simular(resultado);
  }
  const body = { metodo_pago, ...(metodo_pago === 'tarjeta' ? { referencia_pago } : {}) };
  return apiFetch('/pagos/simular', { method: 'POST', body });
}
