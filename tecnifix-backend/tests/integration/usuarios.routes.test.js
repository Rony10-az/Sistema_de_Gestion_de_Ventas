const request = require('supertest');
const app = require('../../src/app');
const pool = require('../../src/config/database');
const { autorizacion } = require('../helpers/token');

const email = `usuario.${Date.now()}@example.com`;
const password = 'Clave-de-prueba-1';

// Borra el usuario creado y cierra las conexiones para que Jest termine.
afterAll(async () => {
  await pool.query('DELETE FROM usuarios WHERE email = $1', [email]);
  await pool.end();
});

describe('usuarios contra la base', () => {
  const admin = autorizacion({ id: 2147483647 });

  test('el admin crea un vendedor, este entra y al desactivarlo ya no', async () => {
    const datos = { nombre: 'Vendedor nuevo', email, password, rol: 'vendedor' };
    const creado = await request(app).post('/usuarios').set('Authorization', admin).send(datos);
    expect(creado.status).toBe(201);
    expect(creado.body).toMatchObject({ email, rol: 'vendedor', activo: true });
    expect(creado.body.password_hash).toBeUndefined();

    const repetido = await request(app)
      .post('/usuarios')
      .set('Authorization', admin)
      .send({ ...datos, email: email.toUpperCase() });
    expect(repetido.status).toBe(409);

    const entrar = () => request(app).post('/auth/login').send({ email, password });
    expect((await entrar()).status).toBe(200);

    const editado = await request(app)
      .put(`/usuarios/${creado.body.id}`)
      .set('Authorization', admin)
      .send({ nombre: 'Vendedor editado', rol: 'vendedor', activo: false });
    expect(editado.body).toMatchObject({ nombre: 'Vendedor editado', activo: false });
    expect((await entrar()).status).toBe(401);

    const lista = await request(app)
      .get(`/usuarios?buscar=${encodeURIComponent(email)}`)
      .set('Authorization', admin);
    expect(lista.body).toMatchObject({ total: 1, pagina: 1, limite: 10 });

    const libre = await request(app)
      .patch(`/usuarios/${creado.body.id}/desbloquear`)
      .set('Authorization', admin);
    expect(libre.body).toMatchObject({ intentos_fallidos: 0, bloqueado_hasta: null });
  });
});
