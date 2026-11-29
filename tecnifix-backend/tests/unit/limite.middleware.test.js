const express = require('express');
const request = require('supertest');
const crearLimiteLogin = require('../../src/middlewares/limite.middleware');

test('tras superar el límite de fallos responde 429; los aciertos no cuentan', async () => {
  const app = express();
  app.post('/login', crearLimiteLogin(2), (req, res) =>
    res.sendStatus(req.query.ok ? 200 : 401)
  );
  const entrar = (ruta) => request(app).post(ruta);

  for (let i = 0; i < 3; i += 1) expect((await entrar('/login?ok=1')).status).toBe(200);
  expect((await entrar('/login')).status).toBe(401);
  expect((await entrar('/login')).status).toBe(401);

  const bloqueado = await entrar('/login');
  expect(bloqueado.status).toBe(429);
  expect(bloqueado.body.error).toMatch('Demasiados intentos');
});
