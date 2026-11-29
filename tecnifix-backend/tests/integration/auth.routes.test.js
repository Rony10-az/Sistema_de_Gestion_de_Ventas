const request = require('supertest');
const app = require('../../src/app');
const pool = require('../../src/config/database');

// Cierra las conexiones para que Jest pueda terminar.
afterAll(() => pool.end());

const entrar = (body) => request(app).post('/auth/login').send(body);

describe('auth', () => {
  test('inicia sesión con un usuario de prueba sin devolver el hash', async () => {
    const res = await entrar({ email: 'ADMIN@tecnifix.pe', password: 'tecnifix123' });
    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
    expect(Object.keys(res.body.usuario).sort()).toEqual(['email', 'id', 'nombre', 'rol']);
  });

  test('con una clave incorrecta responde 401', async () => {
    const res = await entrar({ email: 'admin@tecnifix.pe', password: 'otra-clave' });
    expect(res.status).toBe(401);
  });

  test('sin datos responde 400 con los campos', async () => {
    const res = await entrar({});
    expect(res.status).toBe(400);
    expect(Object.keys(res.body.campos).sort()).toEqual(['email', 'password']);
  });

  test('ya no existe el registro público', async () => {
    const res = await request(app).post('/auth/register').send({});
    expect(res.status).toBe(404);
  });

  test.todo('bloquea la cuenta tras 5 intentos fallidos');
});
