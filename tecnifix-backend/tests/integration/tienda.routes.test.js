const request = require('supertest');
const app = require('../../src/app');
const pool = require('../../src/config/database');

const sku = `TIE-${Date.now()}`;
let id;
let categoria;

beforeAll(async () => {
  categoria = (await pool.query('SELECT id FROM categorias ORDER BY id LIMIT 1')).rows[0].id;
  const { rows } = await pool.query(
    `INSERT INTO productos (sku, nombre, categoria_id, precio_compra, precio_venta, stock, stock_minimo)
     VALUES ($1, 'Producto de tienda', $2, 7, 15.5, 4, 1) RETURNING id`,
    [sku, categoria]
  );
  id = rows[0].id;
});

afterAll(async () => {
  await pool.query('DELETE FROM productos WHERE id = $1', [id]);
  await pool.end();
});

describe('catálogo público contra la base', () => {
  const CAMPOS = [
    'categoria_id', 'codigo_fabricante', 'descripcion', 'gtin', 'id', 'imagen_url', 'marca',
    'nombre', 'precio_venta', 'sku', 'stock', 'stock_minimo',
  ];

  test('lista y detalla sin precio de compra', async () => {
    const lista = await request(app).get(`/tienda/productos?buscar=${sku}&categoria=${categoria}`);
    expect(lista.body.total).toBe(1);
    expect(Object.keys(lista.body.data[0]).sort()).toEqual(CAMPOS);

    const uno = await request(app).get(`/tienda/productos/${id}`);
    expect(uno.body).toMatchObject({ sku, precio_venta: 15.5, stock: 4 });
    expect(Object.keys(uno.body).sort()).toEqual(CAMPOS);
  });

  test('un producto desactivado desaparece del catálogo', async () => {
    await pool.query('UPDATE productos SET activo = FALSE WHERE id = $1', [id]);
    expect((await request(app).get(`/tienda/productos?buscar=${sku}`)).body.total).toBe(0);
    expect((await request(app).get(`/tienda/productos/${id}`)).status).toBe(404);
  });
});
