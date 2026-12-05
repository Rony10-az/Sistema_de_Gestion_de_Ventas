// Reservas de la tienda sin base de datos.

jest.mock('../../src/repositories/reservas.repository');
jest.mock('../../src/repositories/clientes.repository');
jest.mock('../../src/repositories/inventario.repository');
const request = require('supertest');
const repository = require('../../src/repositories/reservas.repository');
const clientes = require('../../src/repositories/clientes.repository');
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
    repository.insertar.mockResolvedValue({ id: 9, codigo: 'R-000009', estado: 'pendiente', fecha: '2026-11-30' });
    enTransaccion.mockImplementation((operacion) => operacion({}));
  });

  test('crea sin sesión y no repite los datos personales', async () => {
    const res = await enviar(reserva());
    expect(res.status).toBe(201);
    expect(res.body).toEqual({
      id: 9,
      codigo: 'R-000009',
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

describe('PATCH /reservas/:id/estado', () => {
  const cambiar = (id, cuerpo, rol = 'vendedor') =>
    request(app)
      .patch(`/reservas/${id}/estado`)
      .set('Authorization', autorizacion({ rol }))
      .send(cuerpo);
  const cerrada = { id: 4, codigo: 'R-000004', nombre: 'Ana', documento: '70123456', telefono: '987654321', estado: 'atendida', fecha: '2026-12-05', cliente_id: null };

  beforeEach(() => {
    enTransaccion.mockImplementation((operacion) => operacion({}));
    clientes.asegurarPorDocumento.mockResolvedValue(15);
    repository.vincularCliente.mockResolvedValue({ ...cerrada, cliente_id: 15 });
    repository.cambiarEstado.mockResolvedValue(cerrada);
    repository.listarDetalles.mockResolvedValue([
      { reserva_id: 4, producto_id: 1, sku: 'TEC-1', nombre: 'Teclado', cantidad: 2, precio_venta: 10 },
    ]);
  });

  test('exige sesión', async () => {
    const res = await request(app).patch('/reservas/4/estado').send({ estado: 'atendida' });
    expect(res.status).toBe(401);
  });

  test('el almacenero no accede', async () => {
    expect((await cambiar(4, { estado: 'atendida' }, 'almacenero')).status).toBe(403);
    expect(repository.cambiarEstado).not.toHaveBeenCalled();
  });

  test.each(['admin', 'vendedor'])('%s atiende una reserva', async (rol) => {
    const res = await cambiar(4, { estado: 'atendida' }, rol);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: 4, codigo: 'R-000004', estado: 'atendida', cliente_id: 15 });
    expect(res.body.items).toEqual([{ producto_id: 1, sku: 'TEC-1', nombre: 'Teclado', cantidad: 2, precio_venta: 10 }]);
    expect(repository.cambiarEstado).toHaveBeenCalledWith({}, 4, 'atendida');
  });

  test('al atender registra a quien reservó como cliente', async () => {
    await cambiar(4, { estado: 'atendida' });
    expect(clientes.asegurarPorDocumento).toHaveBeenCalledWith(
      {},
      { tipo_documento: 'DNI', documento: '70123456', nombre: 'Ana', telefono: '987654321' }
    );
    expect(repository.vincularCliente).toHaveBeenCalledWith({}, 4, 15);
  });

  test('un documento de 11 dígitos se registra como RUC', async () => {
    repository.cambiarEstado.mockResolvedValue({ ...cerrada, documento: '20123456789' });
    await cambiar(4, { estado: 'atendida' });
    expect(clientes.asegurarPorDocumento).toHaveBeenCalledWith(
      {},
      expect.objectContaining({ tipo_documento: 'RUC', documento: '20123456789' })
    );
  });

  test('cancelar no crea ningún cliente', async () => {
    repository.cambiarEstado.mockResolvedValue({ ...cerrada, estado: 'cancelada' });
    const res = await cambiar(4, { estado: 'cancelada' });
    expect(res.body).toMatchObject({ estado: 'cancelada', cliente_id: null });
    expect(clientes.asegurarPorDocumento).not.toHaveBeenCalled();
    expect(repository.vincularCliente).not.toHaveBeenCalled();
  });

  test.each([
    ['pendiente', { estado: 'pendiente' }],
    ['inventado', { estado: 'borrada' }],
    ['sin estado', {}],
    ['número', { estado: 1 }],
  ])('rechaza el estado %s', async (_caso, cuerpo) => {
    const res = await cambiar(4, cuerpo);
    expect(res.status).toBe(400);
    expect(res.body.campos).toHaveProperty('estado');
    expect(repository.cambiarEstado).not.toHaveBeenCalled();
  });

  test.each(['abc', '0', '-1', '1.5', '99999999999'])('rechaza el id %s', async (id) => {
    const res = await cambiar(id, { estado: 'atendida' });
    expect(res.status).toBe(400);
    expect(res.body.campos).toHaveProperty('id');
  });

  test('una reserva que no existe responde 404', async () => {
    repository.cambiarEstado.mockResolvedValue(undefined);
    repository.obtenerPorId.mockResolvedValue(undefined);
    const res = await cambiar(4, { estado: 'cancelada' });
    expect(res.status).toBe(404);
    expect(res.body.error).toBe('Reserva no encontrada');
  });

  test('una reserva ya cerrada responde 409', async () => {
    repository.cambiarEstado.mockResolvedValue(undefined);
    repository.obtenerPorId.mockResolvedValue(cerrada);
    const res = await cambiar(4, { estado: 'cancelada' });
    expect(res.status).toBe(409);
    expect(res.body.error).toBe('La reserva ya está atendida');
    expect(clientes.asegurarPorDocumento).not.toHaveBeenCalled();
  });
});
