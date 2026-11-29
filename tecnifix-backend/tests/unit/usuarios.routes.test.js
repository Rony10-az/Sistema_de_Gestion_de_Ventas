// Rutas, validación y reglas de usuarios sin base de datos.

jest.mock('../../src/repositories/usuarios.repository');
const express = require('express');
const request = require('supertest');
const repository = require('../../src/repositories/usuarios.repository');
const router = require('../../src/routes/usuarios.routes');
const errorMiddleware = require('../../src/middlewares/error.middleware');
const { autorizacion } = require('../helpers/token');

const app = express();
app.use(express.json());
app.use('/usuarios', router);
app.use(errorMiddleware);

const yo = { id: 1, nombre: 'Admin', rol: 'admin', activo: true };
const nuevo = { nombre: 'Ana', email: 'Ana@Example.com', password: 'Clave-de-prueba-1', rol: 'vendedor' };
const admin = autorizacion({ id: 1, rol: 'admin' });

describe('rutas de usuarios', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    jest.spyOn(console, 'error').mockImplementation(() => {});
    repository.obtenerPorId.mockResolvedValue(yo);
    repository.crear.mockImplementation(async ({ passwordHash, ...datos }) => ({ id: 9, ...datos }));
  });

  test.each(['vendedor', 'almacenero'])('el rol %s no puede entrar', async (rol) => {
    const res = await request(app).get('/usuarios').set('Authorization', autorizacion({ rol }));
    expect(res.status).toBe(403);
  });

  test('crea con el correo en minúsculas y la clave cifrada', async () => {
    const res = await request(app).post('/usuarios').set('Authorization', admin).send(nuevo);
    expect(res.status).toBe(201);
    const { email, passwordHash } = repository.crear.mock.calls[0][0];
    expect(email).toBe('ana@example.com');
    expect(passwordHash).not.toBe(nuevo.password);
  });

  test('valida todos los campos', async () => {
    const res = await request(app)
      .post('/usuarios')
      .set('Authorization', admin)
      .send({ nombre: 'A', email: 'no-es-correo', password: '1', rol: 'jefe' });
    expect(res.status).toBe(400);
    expect(Object.keys(res.body.campos).sort()).toEqual(['email', 'nombre', 'password', 'rol']);
    expect(repository.crear).not.toHaveBeenCalled();
  });

  test('un correo repetido responde 409', async () => {
    repository.obtenerPorEmail.mockResolvedValue({ id: 3 });
    const res = await request(app).post('/usuarios').set('Authorization', admin).send(nuevo);
    expect(res.status).toBe(409);
  });

  test.each([
    ['desactivarse', { nombre: 'Admin', rol: 'admin', activo: false }],
    ['cambiar su rol', { nombre: 'Admin', rol: 'vendedor' }],
  ])('el admin no puede %s', async (_caso, cambios) => {
    const res = await request(app).put('/usuarios/1').set('Authorization', admin).send(cambios);
    expect(res.status).toBe(403);
    expect(repository.actualizar).not.toHaveBeenCalled();
  });

  test('editar un usuario que no existe responde 404', async () => {
    repository.obtenerPorId.mockResolvedValue(undefined);
    const res = await request(app)
      .put('/usuarios/99')
      .set('Authorization', admin)
      .send({ nombre: 'Nadie', rol: 'vendedor' });
    expect(res.status).toBe(404);
  });
});
