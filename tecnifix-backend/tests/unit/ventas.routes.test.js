// Prueba rutas, roles y validación de POST /ventas sin base de datos: monta solo el
// router de ventas y simula el service.

jest.mock('../../src/services/ventas.service');
const express = require('express');
const request = require('supertest');
const service = require('../../src/services/ventas.service');
const router = require('../../src/routes/ventas.routes');
const errorMiddleware = require('../../src/middlewares/error.middleware');
const { autorizacion } = require('../helpers/token');

const app = express();
app.use(express.json());
app.use('/ventas', router);
app.use(errorMiddleware);

const como = (rol, id = 7) => autorizacion({ rol, id });
const items = [{ producto_id: 3, cantidad: 2 }];
const boleta = { tipo_comprobante: 'boleta', metodo_pago: 'efectivo', items };
const crear = (cuerpo, rol = 'vendedor') =>
  request(app).post('/ventas').set('Authorization', como(rol)).send(cuerpo);

describe('POST /ventas', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    service.crear.mockResolvedValue({ id: 50, serie_numero: 'B001-000001', items: [] });
  });

  test('sin sesión responde 401 y el almacenero 403', async () => {
    expect((await request(app).post('/ventas').send(boleta)).status).toBe(401);
    expect((await crear(boleta, 'almacenero')).status).toBe(403);
    expect(service.crear).not.toHaveBeenCalled();
  });

  test.each(['admin', 'vendedor'])('el rol %s registra una venta y recibe 201', async (rol) => {
    const res = await crear(boleta, rol);
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ id: 50, serie_numero: 'B001-000001', items: [] });
    expect(service.crear).toHaveBeenCalledWith(
      { cliente_id: null, tipo_comprobante: 'boleta', metodo_pago: 'efectivo', items },
      expect.objectContaining({ id: 7, rol })
    );
  });

  test('cliente_id null o ausente es una boleta sin cliente', async () => {
    await crear({ ...boleta, cliente_id: null });
    await crear(boleta);
    expect(service.crear.mock.calls.map(([datos]) => datos.cliente_id)).toEqual([null, null]);
  });

  test('con tarjeta pasa la referencia limpia; con otro método se descarta', async () => {
    await crear({ ...boleta, metodo_pago: 'tarjeta', referencia_pago: ' 4111111111111111 ' });
    await crear({ ...boleta, metodo_pago: 'yape', referencia_pago: 'basura' });
    expect(service.crear.mock.calls[0][0].referencia_pago).toBe('4111111111111111');
    expect(service.crear.mock.calls[1][0]).not.toHaveProperty('referencia_pago');
  });

  test('ignora campos que el servidor calcula, como el precio o el total', async () => {
    await crear({ ...boleta, total: 1, items: [{ producto_id: 3, cantidad: 2, precio_unitario: 1 }] });
    expect(service.crear.mock.calls[0][0]).toEqual({
      cliente_id: null,
      tipo_comprobante: 'boleta',
      metodo_pago: 'efectivo',
      items,
    });
  });

  test('la factura sin cliente responde 400 con campos', async () => {
    const res = await crear({ ...boleta, tipo_comprobante: 'factura' });
    expect(res.status).toBe(400);
    expect(res.body).toEqual({
      error: 'Datos inválidos',
      campos: { cliente_id: 'La factura exige un cliente' },
    });
  });

  test('la tarjeta sin referencia responde 400 con campos', async () => {
    const res = await crear({ ...boleta, metodo_pago: 'tarjeta' });
    expect(res.status).toBe(400);
    expect(res.body.campos.referencia_pago).toBe('La referencia es obligatoria con tarjeta');
  });

  test('los errores de las líneas llegan con su posición', async () => {
    const res = await crear({
      ...boleta,
      items: [{ producto_id: 3, cantidad: 2 }, { producto_id: 4, cantidad: 0 }, { cantidad: 1 }],
    });
    expect(res.status).toBe(400);
    expect(res.body.campos).toMatchObject({
      'items.1.cantidad': 'La cantidad debe ser mayor que 0',
      'items.2.producto_id': 'Elige un producto',
    });
  });

  test.each([
    ['sin items', { items: [] }],
    ['con más de 100 líneas', { items: Array.from({ length: 101 }, (_, i) => ({ producto_id: i + 1, cantidad: 1 })) }],
    ['con un producto repetido', { items: [...items, ...items] }],
    ['con cantidad decimal', { items: [{ producto_id: 3, cantidad: 1.5 }] }],
    ['con cantidad demasiado alta', { items: [{ producto_id: 3, cantidad: 1000001 }] }],
    ['con comprobante desconocido', { tipo_comprobante: 'ticket' }],
    ['con método de pago desconocido', { metodo_pago: 'paypal' }],
    ['con cliente no válido', { cliente_id: 'abc' }],
  ])('un cuerpo %s responde 400', async (_caso, cambio) => {
    const res = await crear({ ...boleta, ...cambio });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Datos inválidos');
    expect(service.crear).not.toHaveBeenCalled();
  });

  test('los errores del service llegan con su código', async () => {
    service.crear.mockRejectedValue(
      Object.assign(new Error('Stock insuficiente para Mouse'), { status: 409 })
    );
    const res = await crear(boleta);
    expect(res.status).toBe(409);
    expect(res.body).toEqual({ error: 'Stock insuficiente para Mouse' });
  });
});
