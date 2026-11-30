// Reservas de la tienda sin base de datos.

jest.mock('../../src/repositories/reservas.repository');
jest.mock('../../src/repositories/inventario.repository');
const request = require('supertest');
const repository = require('../../src/repositories/reservas.repository');
const { enTransaccion } = require('../../src/repositories/inventario.repository');
const crearLimiteReservas = require('../../src/middlewares/limite-reservas.middleware');
const app = require('../../src/app');
const { autorizacion } = require('../helpers/token');

const reserva = (cambios = {}) => ({
  nombre: 'Ana Torres',
  documento: '70123456',
  telefono: '987654321',
  items: [{ producto_id: 1, cantidad: 2 }],
  ...cambios,
});
const enviar = (cuerpo) => request(app).post('/tienda/reservas').send(cuerpo);

describe('POST /tienda/reservas', () => {
  beforeEach(() => {
    repository.productosPorIds.mockResolvedValue([
      { id: 1, nombre: 'Teclado', stock: 5, activo: true },
    ]);
    repository.insertar.mockResolvedValue({ id: 9, estado: 'pendiente', fecha: '2026-11-30' });
    enTransaccion.mockImplementation((operacion) => operacion({}));
  });

  test('crea sin sesión y no repite los datos personales', async () => {
    const res = await enviar(reserva());
    expect(res.status).toBe(201);
    expect(res.body).toEqual({
      id: 9,
      estado: 'pendiente',
      fecha: '2026-11-30',
      items: [{ producto_id: 1, nombre: 'Teclado', cantidad: 2 }],
    });
    expect(repository.insertarDetalle).toHaveBeenCalledTimes(1);
  });

  test.each([
    ['nombre', { nombre: 'A' }],
    ['documento', { documento: '123' }],
    ['telefono', { telefono: '123456789' }],
    ['items', { items: [] }],
    ['items.0.cantidad', { items: [{ producto_id: 1, cantidad: 0 }] }],
    ['items', { items: [{ producto_id: 1, cantidad: 1 }, { producto_id: 1, cantidad: 1 }] }],
  ])('rechaza %s inválido', async (campo, cambios) => {
    const res = await enviar(reserva(cambios));
    expect(res.status).toBe(400);
    expect(res.body.campos).toHaveProperty([campo]);
    expect(repository.insertar).not.toHaveBeenCalled();
  });

  test('sin stock suficiente responde 409 y no guarda', async () => {
    const res = await enviar(reserva({ items: [{ producto_id: 1, cantidad: 6 }] }));
    expect(res.status).toBe(409);
    expect(res.body.error).toBe('Stock insuficiente para Teclado');
    expect(repository.insertar).not.toHaveBeenCalled();
  });

  test.each([
    ['inexistente', []],
    ['desactivado', [{ id: 1, nombre: 'Teclado', stock: 5, activo: false }]],
  ])('un producto %s responde 400', async (_caso, productos) => {
    repository.productosPorIds.mockResolvedValue(productos);
    const res = await enviar(reserva());
    expect(res.status).toBe(400);
    expect(res.body.campos).toHaveProperty(['items.0.producto_id']);
  });

  test('limita las reservas por IP', async () => {
    const express = require('express');
    const limitada = express();
    limitada.post('/r', crearLimiteReservas(2), (req, res) => res.sendStatus(201));
    await request(limitada).post('/r');
    await request(limitada).post('/r');
    expect((await request(limitada).post('/r')).status).toBe(429);
  });
});

describe('GET /reservas', () => {
  beforeEach(() => {
    repository.listar.mockResolvedValue({ filas: [], total: 0 });
  });

  test('exige sesión', async () => {
    expect((await request(app).get('/reservas')).status).toBe(401);
  });

  test('el almacenero no accede', async () => {
    const res = await request(app)
      .get('/reservas')
      .set('Authorization', autorizacion({ rol: 'almacenero' }));
    expect(res.status).toBe(403);
  });

  test.each(['admin', 'vendedor'])('%s lista paginado', async (rol) => {
    const res = await request(app).get('/reservas').set('Authorization', autorizacion({ rol }));
    expect(res.body).toEqual({ data: [], total: 0, pagina: 1, limite: 10 });
    expect(repository.listarDetalles).not.toHaveBeenCalled();
  });
});
