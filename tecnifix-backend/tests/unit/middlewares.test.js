const authMiddleware = require('../../src/middlewares/auth.middleware');
const errorMiddleware = require('../../src/middlewares/error.middleware');
const { autorizacion } = require('../helpers/token');

function respuesta() {
  const res = {};
  res.status = jest.fn(() => res);
  res.json = jest.fn(() => res);
  return res;
}

describe('auth.middleware', () => {
  test.each([
    ['sin cabecera', undefined],
    ['con un token inválido', 'Bearer abc'],
  ])('responde 401 %s', async (_caso, authorization) => {
    const res = respuesta();
    const next = jest.fn();
    await authMiddleware({ headers: { authorization } }, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  test('con un token válido deja el usuario en req.usuario', async () => {
    const req = { headers: { authorization: autorizacion({ id: 5 }) } };
    const next = jest.fn();
    await authMiddleware(req, respuesta(), next);
    expect(req.usuario).toMatchObject({ id: 5 });
    expect(next).toHaveBeenCalled();
  });
});

describe('error.middleware', () => {
  const manejar = (error) => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const res = respuesta();
    errorMiddleware(error, {}, res, jest.fn());
    return res;
  };
  const conDatos = (mensaje, extra) => Object.assign(new Error(mensaje), extra);

  test('usa el status del error y devuelve su mensaje y sus campos', () => {
    const res = manejar(conDatos('Datos inválidos', { status: 400, campos: { a: 'x' } }));
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ error: 'Datos inválidos', campos: { a: 'x' } });
  });

  test.each([
    ['sin status', conDatos('relation "usuarios" does not exist')],
    ['con status 500', conDatos('detalle interno', { status: 500 })],
  ])('un fallo %s responde 500 sin detalles', (_caso, error) => {
    const res = manejar(error);
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ error: 'Error interno' });
  });

  test.each([
    ['entity.parse.failed', 400, 'El cuerpo no es un JSON válido'],
    ['entity.too.large', 413, 'El cuerpo es demasiado grande'],
  ])('traduce el error %s', (type, status, mensaje) => {
    const res = manejar(conDatos('Unexpected token', { type, status }));
    expect(res.status).toHaveBeenCalledWith(status);
    expect(res.json).toHaveBeenCalledWith({ error: mensaje });
  });
});
