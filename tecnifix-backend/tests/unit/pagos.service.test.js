const { evaluarPago, TARJETA_RECHAZADA } = require('../../src/services/pagos.service');

describe('pagos.service', () => {
  test.each(['efectivo', 'yape'])('%s siempre se aprueba', (metodo_pago) => {
    expect(evaluarPago({ metodo_pago })).toEqual({ aprobado: true, mensaje: 'Pago aprobado' });
  });

  test('con efectivo o yape la referencia se ignora, aunque sea la rechazada', () => {
    expect(evaluarPago({ metodo_pago: 'efectivo', referencia_pago: TARJETA_RECHAZADA }).aprobado).toBe(true);
    expect(evaluarPago({ metodo_pago: 'yape', referencia_pago: TARJETA_RECHAZADA }).aprobado).toBe(true);
  });

  test('una tarjeta común se aprueba', () => {
    expect(evaluarPago({ metodo_pago: 'tarjeta', referencia_pago: '4111111111111111' })).toEqual({
      aprobado: true,
      mensaje: 'Pago aprobado',
    });
  });

  test('la tarjeta se rechaza solo con la referencia 4000000000000002', () => {
    expect(TARJETA_RECHAZADA).toBe('4000000000000002');
    expect(evaluarPago({ metodo_pago: 'tarjeta', referencia_pago: '4000000000000002' })).toEqual({
      aprobado: false,
      mensaje: 'Tarjeta rechazada',
    });
    expect(evaluarPago({ metodo_pago: 'tarjeta', referencia_pago: '4000000000000003' }).aprobado).toBe(true);
  });
});
