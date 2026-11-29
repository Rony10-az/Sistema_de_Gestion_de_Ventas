// Sesiones contra la base, sin simulación.
jest.unmock('../../src/services/sesion.service');
const request = require('supertest');
const app = require('../../src/app');
const pool = require('../../src/config/database');
const { autorizacion } = require('../helpers/token');

const email = `sesion.${Date.now()}@example.com`;
let id;

beforeAll(async () => {
  const { rows } = await pool.query(
    `INSERT INTO usuarios (nombre, email, password_hash, rol)
     VALUES ('Sesion', $1, 'sin-clave', 'vendedor') RETURNING id`,
    [email]
  );
  id = rows[0].id;
});

afterAll(async () => {
  await pool.query('DELETE FROM usuarios WHERE id = $1', [id]);
  await pool.end();
});

describe('sesiones abiertas', () => {
  const pedir = () =>
    request(app).get('/ventas').set('Authorization', autorizacion({ id, rol: 'vendedor' }));

  test('el mismo token deja de servir al cambiar el rol o desactivar', async () => {
    expect((await pedir()).status).toBe(200);

    await pool.query("UPDATE usuarios SET rol = 'almacenero' WHERE id = $1", [id]);
    expect((await pedir()).status).toBe(403);

    await pool.query("UPDATE usuarios SET rol = 'vendedor', activo = FALSE WHERE id = $1", [id]);
    expect((await pedir()).status).toBe(401);
  });

  test('un usuario que no existe responde 401', async () => {
    const res = await request(app)
      .get('/ventas')
      .set('Authorization', autorizacion({ id: 2147483647 }));
    expect(res.status).toBe(401);
  });
});
