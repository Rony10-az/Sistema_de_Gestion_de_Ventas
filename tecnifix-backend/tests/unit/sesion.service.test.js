jest.unmock('../../src/services/sesion.service');
jest.mock('../../src/repositories/sesion.repository');
const repository = require('../../src/repositories/sesion.repository');
const { usuarioDeSesion } = require('../../src/services/sesion.service');

const guardado = { id: 5, nombre: 'Ana', email: 'ana@example.com', rol: 'almacenero', activo: true };

describe('sesion.service', () => {
  test('manda el rol de la base, no el del token', async () => {
    repository.buscarPorId.mockResolvedValue(guardado);
    await expect(usuarioDeSesion({ id: 5, rol: 'admin' })).resolves.toEqual({
      id: 5,
      nombre: 'Ana',
      email: 'ana@example.com',
      rol: 'almacenero',
    });
  });

  test.each([
    ['ya no existe', undefined],
    ['está desactivado', { ...guardado, activo: false }],
  ])('rechaza al usuario que %s', async (_caso, usuario) => {
    repository.buscarPorId.mockResolvedValue(usuario);
    await expect(usuarioDeSesion({ id: 5 })).resolves.toBeNull();
  });
});
