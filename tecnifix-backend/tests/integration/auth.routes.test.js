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

  test('bloquea la cuenta tras 5 intentos fallidos', async () => {
    const email = `bloqueo.${Date.now()}@example.com`;
    await pool.query(
      `INSERT INTO usuarios (nombre, email, password_hash, rol)
       SELECT 'Bloqueo', $1, password_hash, 'vendedor' FROM usuarios WHERE email = 'vendedor@tecnifix.pe'`,
      [email]
    );
    try {
      for (let i = 0; i < 5; i += 1) {
        expect((await entrar({ email, password: 'mala' })).status).toBe(401);
      }
      expect((await entrar({ email, password: 'tecnifix123' })).status).toBe(423);

      // Cuando vence el bloqueo vuelve a entrar y la cuenta queda limpia.
      await pool.query(
        "UPDATE usuarios SET bloqueado_hasta = NOW() - interval '1 minute' WHERE email = $1",
        [email]
      );
      expect((await entrar({ email, password: 'tecnifix123' })).status).toBe(200);
      const { rows } = await pool.query(
        'SELECT intentos_fallidos, bloqueado_hasta FROM usuarios WHERE email = $1',
        [email]
      );
      expect(rows[0]).toEqual({ intentos_fallidos: 0, bloqueado_hasta: null });
    } finally {
      await pool.query('DELETE FROM usuarios WHERE email = $1', [email]);
    }
  });
});
