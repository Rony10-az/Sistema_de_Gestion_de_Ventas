// Catálogo público sin base de datos.

jest.mock('../../src/repositories/tienda.repository');
const request = require('supertest');
const repository = require('../../src/repositories/tienda.repository');
const app = require('../../src/app');

describe('catálogo público', () => {
  beforeEach(() => {
    repository.listarCategorias.mockResolvedValue([{ id: 1, nombre: 'General' }]);
    repository.listarProductos.mockResolvedValue({ filas: [], total: 0 });
    repository.obtenerProducto.mockResolvedValue(undefined);
  });

  test('no pide sesión', async () => {
    const res = await request(app).get('/tienda/categorias');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([{ id: 1, nombre: 'General' }]);
  });

  test('pagina y usa valores por defecto ante una consulta mal escrita', async () => {
    const res = await request(app).get('/tienda/productos?pagina=-1&limite=9999&categoria=abc');
    expect(res.body).toEqual({ data: [], total: 0, pagina: 1, limite: 10 });
    expect(repository.listarProductos).toHaveBeenCalledWith(
      expect.objectContaining({ buscar: '', categoria: undefined, limite: 10, desplazamiento: 0 })
    );
  });

  test.each([
    ['999', 404],
    ['abc', 400],
  ])('el producto %s responde %i', async (id, status) => {
    const res = await request(app).get(`/tienda/productos/${id}`);
    expect(res.status).toBe(status);
  });

  test.each(['post', 'put', 'delete'])('no admite %s', async (metodo) => {
    const res = await request(app)[metodo]('/tienda/productos');
    expect(res.status).toBe(404);
  });
});
