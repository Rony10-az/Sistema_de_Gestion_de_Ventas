// Prueba rutas, roles y validación sin base de datos: monta solo el router de pagos.
// La simulación no guarda nada, así que no hay repositorio que simular.

const express = require('express');
const request = require('supertest');
const router = require('../../src/routes/pagos.routes');
const errorMiddleware = require('../../src/middlewares/error.middleware');
const { autorizacion } = require('../helpers/token');

const app = express();
app.use(express.json());
app.use('/pagos', router);
app.use(errorMiddleware);

const como = (rol) => autorizacion({ rol });
const simular = (rol, cuerpo) =>
  request(app).post('/pagos/simular').set('Authorization', como(rol)).send(cuerpo);

describe('rutas de pagos', () => {
  test('sin sesión responde 401', async () => {
    const res = await request(app).post('/pagos/simular').send({ metodo_pago: 'efectivo' });
    expect(res.status).toBe(401);
  });

  test('el almacenero recibe 403', async () => {
    const res = await simular('almacenero', { metodo_pago: 'efectivo' });
    expect(res.status).toBe(403);
  });

  test.each(['admin', 'vendedor'])('el rol %s simula un pago aprobado', async (rol) => {
    const res = await simular(rol, { metodo_pago: 'yape' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ aprobado: true, mensaje: 'Pago aprobado' });
  });

  test('con efectivo o yape la referencia se ignora, aunque no sea válida', async () => {
    for (const metodo_pago of ['efectivo', 'yape']) {
      for (const referencia_pago of ['abc', '', null, 123]) {
        const res = await simular('vendedor', { metodo_pago, referencia_pago });
        expect(res.status).toBe(200);
        expect(res.body.aprobado).toBe(true);
      }
    }
    // Ni siquiera la referencia de la tarjeta rechazada afecta a otro método.
    const res = await simular('vendedor', {
      metodo_pago: 'efectivo',
      referencia_pago: '4000000000000002',
    });
    expect(res.body.aprobado).toBe(true);
  });

  test('una tarjeta aprobada y la tarjeta de prueba rechazada responden 200', async () => {
    const aprobada = await simular('vendedor', {
      metodo_pago: 'tarjeta',
      referencia_pago: '4111111111111111',
    });
    expect(aprobada.status).toBe(200);
    expect(aprobada.body.aprobado).toBe(true);

    const rechazada = await simular('vendedor', {
      metodo_pago: 'tarjeta',
      referencia_pago: '4000000000000002',
    });
    expect(rechazada.status).toBe(200);
    expect(rechazada.body).toEqual({ aprobado: false, mensaje: 'Tarjeta rechazada' });
  });

  test('la tarjeta sin referencia responde 400 con campos', async () => {
    const res = await simular('vendedor', { metodo_pago: 'tarjeta' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Datos inválidos');
    expect(res.body.campos.referencia_pago).toBe('La referencia es obligatoria con tarjeta');
  });

  test.each(['123', '4000-0000-0000-0002', '40000000000000020000', 4000000000000002])(
    'la referencia %s no es válida',
    async (referencia_pago) => {
      const res = await simular('vendedor', { metodo_pago: 'tarjeta', referencia_pago });
      expect(res.status).toBe(400);
      expect(res.body.campos).toHaveProperty('referencia_pago');
    }
  );

  test('un método desconocido o ausente responde 400', async () => {
    const otro = await simular('vendedor', { metodo_pago: 'paypal' });
    expect(otro.status).toBe(400);
    expect(otro.body.campos).toHaveProperty('metodo_pago');

    const ausente = await simular('vendedor', {});
    expect(ausente.status).toBe(400);
    expect(ausente.body.campos).toHaveProperty('metodo_pago');
  });
});
