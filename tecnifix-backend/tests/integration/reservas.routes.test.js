const request = require('supertest');
const app = require('../../src/app');
const pool = require('../../src/config/database');
const { autorizacion } = require('../helpers/token');

const marca = Date.now();
const sku = `RES-${marca}`;
const nombre = `Cliente reserva ${marca}`;
let id;

beforeAll(async () => {
  const categoria = (await pool.query('SELECT id FROM categorias ORDER BY id LIMIT 1')).rows[0].id;
  const { rows } = await pool.query(
    `INSERT INTO productos (sku, nombre, categoria_id, precio_compra, precio_venta, stock, stock_minimo)
     VALUES ($1, 'Producto reservable', $2, 7, 15.5, 4, 1) RETURNING id`,
    [sku, categoria]
  );
  id = rows[0].id;
});

afterAll(async () => {
  await pool.query('DELETE FROM reservas WHERE nombre = $1', [nombre]);
  await pool.query('DELETE FROM productos WHERE id = $1', [id]);
  await pool.end();
});

const reservar = (cantidad) =>
  request(app)
    .post('/tienda/reservas')
    .send({ nombre, documento: '70123456', telefono: '987654321', items: [{ producto_id: id, cantidad }] });

const listar = () =>
  request(app)
    .get(`/reservas?buscar=${encodeURIComponent(nombre)}`)
    .set('Authorization', autorizacion({ rol: 'vendedor' }));

describe('reservas contra la base', () => {
  test('se guarda, aparece en la lista y no descuenta stock', async () => {
    const creada = await reservar(3);
    expect(creada.status).toBe(201);

    const { body } = await listar();
    expect(body.total).toBe(1);
    expect(body.data[0]).toMatchObject({
      id: creada.body.id,
      nombre,
      documento: '70123456',
      estado: 'pendiente',
      items: [{ producto_id: id, sku, cantidad: 3, precio_venta: 15.5 }],
    });

    const { rows } = await pool.query(
      `SELECT stock,
              (SELECT COUNT(*)::int FROM movimientos_inventario WHERE producto_id = $1) AS movimientos
       FROM productos WHERE id = $1`,
      [id]
    );
    expect(rows[0]).toEqual({ stock: 4, movimientos: 0 });
  });

  test('pedir más que el stock no guarda nada', async () => {
    expect((await reservar(5)).status).toBe(409);
    expect((await listar()).body.total).toBe(1);
  });
});
