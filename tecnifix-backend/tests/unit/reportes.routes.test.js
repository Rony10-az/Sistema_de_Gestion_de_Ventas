// Prueba rutas, roles y validación sin base de datos: monta solo el router de reportes
// y simula el service.

jest.mock('../../src/services/reportes.service');
const express = require('express');
const request = require('supertest');
const service = require('../../src/services/reportes.service');
const router = require('../../src/routes/reportes.routes');
const errorMiddleware = require('../../src/middlewares/error.middleware');
const { autorizacion } = require('../helpers/token');

const app = express();
app.use(express.json());
app.use('/reportes', router);
app.use(errorMiddleware);

const como = (rol, id = 7) => autorizacion({ rol, id });
const pedir = (ruta, rol = 'admin') => request(app).get(`/reportes${ruta}`).set('Authorization', como(rol));

describe('GET /reportes/resumen', () => {
  const POR_DEFECTO = { desde: '', hasta: '', limite: 5 };

  beforeEach(() => {
    jest.resetAllMocks();
    service.resumen.mockResolvedValue({ total_vendido: 0 });
  });

  test('sin sesión responde 401 y el almacenero 403', async () => {
    expect((await request(app).get('/reportes/resumen')).status).toBe(401);
    expect((await pedir('/resumen', 'almacenero')).status).toBe(403);
    expect(service.resumen).not.toHaveBeenCalled();
  });

  test.each(['admin', 'vendedor'])('el rol %s recibe el resumen', async (rol) => {
    const res = await pedir('/resumen', rol);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ total_vendido: 0 });
    expect(service.resumen).toHaveBeenCalledWith(POR_DEFECTO, expect.objectContaining({ rol, id: 7 }));
  });

  test('pasa las fechas ya limpias al service', async () => {
    await pedir('/resumen?desde=2026-03-01&hasta=2026-03-31');
    expect(service.resumen.mock.calls[0][0]).toEqual({ ...POR_DEFECTO, desde: '2026-03-01', hasta: '2026-03-31' });
  });

  test.each([
    ['desde=2026-13-45&hasta=ayer', { desde: '', hasta: '' }],
    ['desde=2026-02-31', { desde: '' }],
    ['desde=2026-3-1', { desde: '' }],
    ['hasta=2026-03-31&hasta=2026-04-01', { hasta: '' }],
  ])('una fecha mal escrita se ignora: %s', async (consulta, esperado) => {
    const res = await pedir(`/resumen?${consulta}`);
    expect(res.status).toBe(200);
    expect(service.resumen.mock.calls[0][0]).toEqual({ ...POR_DEFECTO, ...esperado });
  });

  test('los errores del service llegan con su código', async () => {
    service.resumen.mockRejectedValue(
      Object.assign(new Error('El rango no puede pasar de 366 días'), { status: 400 })
    );
    const res = await pedir('/resumen?desde=2020-01-01');
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'El rango no puede pasar de 366 días' });
  });
});

describe('GET /reportes/productos-mas-vendidos', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    service.productosMasVendidos.mockResolvedValue([{ producto_id: 3, unidades: 4 }]);
  });

  test('sin sesión responde 401; vendedor y almacenero, 403', async () => {
    expect((await request(app).get('/reportes/productos-mas-vendidos')).status).toBe(401);
    expect((await pedir('/productos-mas-vendidos', 'vendedor')).status).toBe(403);
    expect((await pedir('/productos-mas-vendidos', 'almacenero')).status).toBe(403);
    expect(service.productosMasVendidos).not.toHaveBeenCalled();
  });

  test('el admin recibe la lista y el límite por defecto es 5', async () => {
    const res = await pedir('/productos-mas-vendidos');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([{ producto_id: 3, unidades: 4 }]);
    expect(service.productosMasVendidos).toHaveBeenCalledWith({ desde: '', hasta: '', limite: 5 });
  });

  test.each([
    ['limite=10', 10],
    ['limite=100', 100],
    ['limite=0', 5],
    ['limite=101', 5],
    ['limite=abc', 5],
    ['limite=2.5', 5],
  ])('limite: %s', async (consulta, esperado) => {
    await pedir(`/productos-mas-vendidos?${consulta}`);
    expect(service.productosMasVendidos.mock.calls[0][0].limite).toBe(esperado);
  });
});
