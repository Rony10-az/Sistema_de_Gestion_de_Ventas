// Prueba rutas, roles y validación de las rutas de ventas sin base de datos: monta solo
// el router de ventas y simula el service.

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

describe('GET /ventas', () => {
  const POR_DEFECTO = { pagina: 1, limite: 10, buscar: '', desde: '', hasta: '', estado: '' };
  const listar = (consulta = '', rol = 'vendedor') =>
    request(app).get(`/ventas${consulta}`).set('Authorization', como(rol));
  const filtrosUsados = () => service.listar.mock.calls[0][0];

  beforeEach(() => {
    jest.resetAllMocks();
    service.listar.mockResolvedValue({ data: [], total: 0, pagina: 1, limite: 10 });
  });

  test('sin sesión responde 401 y el almacenero 403', async () => {
    expect((await request(app).get('/ventas')).status).toBe(401);
    expect((await listar('', 'almacenero')).status).toBe(403);
    expect(service.listar).not.toHaveBeenCalled();
  });

  test.each(['admin', 'vendedor'])('el rol %s lista con el formato del contrato', async (rol) => {
    const res = await listar('', rol);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ data: [], total: 0, pagina: 1, limite: 10 });
    expect(service.listar).toHaveBeenCalledWith(POR_DEFECTO, expect.objectContaining({ rol, id: 7 }));
  });

  test('pasa los filtros ya limpios al service', async () => {
    await listar('?pagina=2&limite=5&buscar=%20Ana%20&desde=2026-03-01&hasta=2026-03-31&estado=anulada');
    expect(filtrosUsados()).toEqual({
      pagina: 2,
      limite: 5,
      buscar: 'Ana',
      desde: '2026-03-01',
      hasta: '2026-03-31',
      estado: 'anulada',
    });
  });

  test.each([
    ['pagina=0&limite=500', { pagina: 1, limite: 10 }],
    ['pagina=abc&limite=-3', { pagina: 1, limite: 10 }],
    ['limite=100', { limite: 100 }],
    [`buscar=${'a'.repeat(61)}`, { buscar: '' }],
    ['desde=2026-13-45&hasta=ayer', { desde: '', hasta: '' }],
    ['desde=2026-02-31', { desde: '' }],
    ['desde=2026-3-1', { desde: '' }],
    ['estado=cualquiera', { estado: '' }],
    ['estado=pagada&estado=anulada', { estado: '' }],
  ])('un valor mal escrito toma el valor por defecto: %s', async (consulta, esperado) => {
    const res = await listar(`?${consulta}`);
    expect(res.status).toBe(200);
    expect(filtrosUsados()).toEqual({ ...POR_DEFECTO, ...esperado });
  });
});

describe('GET /ventas/:id', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    service.obtenerPorId.mockResolvedValue({ id: 12, items: [] });
  });

  test('sin sesión responde 401 y el almacenero 403', async () => {
    expect((await request(app).get('/ventas/12')).status).toBe(401);
    const res = await request(app).get('/ventas/12').set('Authorization', como('almacenero'));
    expect(res.status).toBe(403);
  });

  test('devuelve la venta y pasa el id numérico y el usuario al service', async () => {
    const res = await request(app).get('/ventas/12').set('Authorization', como('vendedor'));
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ id: 12, items: [] });
    expect(service.obtenerPorId).toHaveBeenCalledWith(12, expect.objectContaining({ id: 7 }));
  });

  test.each(['abc', '0', '-1', '1.5', '2147483648'])('el id %s responde 400', async (id) => {
    const res = await request(app).get(`/ventas/${id}`).set('Authorization', como('admin'));
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Datos inválidos', campos: { id: expect.any(String) } });
    expect(service.obtenerPorId).not.toHaveBeenCalled();
  });

  test('una venta inexistente o ajena responde 404', async () => {
    service.obtenerPorId.mockRejectedValue(
      Object.assign(new Error('Venta no encontrada'), { status: 404 })
    );
    const res = await request(app).get('/ventas/99').set('Authorization', como('vendedor'));
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'Venta no encontrada' });
  });
});

describe('PATCH /ventas/:id/anular', () => {
  const anular = (id = 12, cuerpo, rol = 'admin') => {
    const peticion = request(app).patch(`/ventas/${id}/anular`).set('Authorization', como(rol, 1));
    return cuerpo === undefined ? peticion : peticion.send(cuerpo);
  };

  beforeEach(() => {
    jest.resetAllMocks();
    service.anular.mockResolvedValue({ id: 12, estado: 'anulada', items: [] });
  });

  test('sin sesión responde 401', async () => {
    expect((await request(app).patch('/ventas/12/anular')).status).toBe(401);
  });

  test.each(['vendedor', 'almacenero'])('el rol %s recibe 403', async (rol) => {
    const res = await anular(12, { motivo: 'Devolución del cliente' }, rol);
    expect(res.status).toBe(403);
    expect(service.anular).not.toHaveBeenCalled();
  });

  test('el admin anula con motivo y recibe la venta anulada', async () => {
    const res = await anular(12, { motivo: '  Devolución del cliente  ' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ id: 12, estado: 'anulada', items: [] });
    expect(service.anular).toHaveBeenCalledWith(
      12,
      'Devolución del cliente',
      expect.objectContaining({ id: 1, rol: 'admin' })
    );
  });

  test.each([
    ['sin cuerpo', undefined],
    ['con cuerpo vacío', {}],
    ['con motivo vacío', { motivo: '' }],
    ['con motivo null', { motivo: null }],
  ])('el motivo es opcional: %s', async (_caso, cuerpo) => {
    const res = await anular(12, cuerpo);
    expect(res.status).toBe(200);
    expect(service.anular.mock.calls[0][1]).toBeNull();
  });

  test.each([
    ['muy corto', { motivo: 'no' }],
    ['de solo espacios con letras sueltas', { motivo: '  a  ' }],
    ['muy largo', { motivo: 'x'.repeat(201) }],
    ['que no es texto', { motivo: 12345 }],
  ])('un motivo %s responde 400 con campos', async (_caso, cuerpo) => {
    const res = await anular(12, cuerpo);
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Datos inválidos');
    expect(res.body.campos).toHaveProperty('motivo');
    expect(service.anular).not.toHaveBeenCalled();
  });

  test.each(['abc', '0', '2147483648'])('el id %s responde 400', async (id) => {
    const res = await anular(id, {});
    expect(res.status).toBe(400);
    expect(res.body.campos).toHaveProperty('id');
  });

  test('los errores del service llegan con su código', async () => {
    service.anular.mockRejectedValue(
      Object.assign(new Error('La venta ya está anulada'), { status: 409 })
    );
    const res = await anular(12, {});
    expect(res.status).toBe(409);
    expect(res.body).toEqual({ error: 'La venta ya está anulada' });
  });
});
