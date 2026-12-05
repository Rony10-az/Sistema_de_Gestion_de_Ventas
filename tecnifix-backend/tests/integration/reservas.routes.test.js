const request = require('supertest');
const app = require('../../src/app');
const pool = require('../../src/config/database');
const { autorizacion } = require('../helpers/token');

const marca = Date.now();
const sku = `RES-${marca}`;
const nombre = `Cliente reserva ${marca}`;
// Un DNI propio de esta prueba, para no tocar clientes reales.
const dni = String(marca).slice(-8);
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
  await pool.query('DELETE FROM clientes WHERE documento = $1', [dni]);
  await pool.query('DELETE FROM productos WHERE id = $1', [id]);
  await pool.end();
});

const reservar = (cantidad) =>
  request(app)
    .post('/tienda/reservas')
    .send({ nombre, documento: dni, telefono: '987654321', items: [{ producto_id: id, cantidad }] });

const listar = () =>
  request(app)
    .get(`/reservas?buscar=${encodeURIComponent(nombre)}`)
    .set('Authorization', autorizacion({ rol: 'vendedor' }));

describe('reservas contra la base', () => {
  test('se guarda, aparece en la lista y no descuenta stock', async () => {
    const creada = await reservar(3);
    expect(creada.status).toBe(201);
    expect(creada.body.codigo).toBe(`R-${String(creada.body.id).padStart(6, '0')}`);

    const { body } = await listar();
    expect(body.total).toBe(1);
    expect(body.data[0]).toMatchObject({
      id: creada.body.id,
      codigo: creada.body.codigo,
      nombre,
      documento: dni,
      estado: 'pendiente',
      cliente_id: null,
      items: [{ producto_id: id, sku, cantidad: 3, precio_venta: 15.5 }],
    });

    // También se encuentra escribiendo el código de la reserva.
    const porCodigo = await request(app)
      .get(`/reservas?buscar=${creada.body.codigo}`)
      .set('Authorization', autorizacion({ rol: 'vendedor' }));
    expect(porCodigo.body.data.map((r) => r.id)).toContain(creada.body.id);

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

  test('atender o cancelar cambia el estado una sola vez y no mueve el stock', async () => {
    const { body: { id: reservaId } } = await reservar(1);
    const cambiar = (estado, rol = 'vendedor') =>
      request(app)
        .patch(`/reservas/${reservaId}/estado`)
        .set('Authorization', autorizacion({ rol }))
        .send({ estado });

    const atendida = await cambiar('atendida');
    expect(atendida.status).toBe(200);
    expect(atendida.body).toMatchObject({ id: reservaId, estado: 'atendida' });
    expect(atendida.body.items).toHaveLength(1);

    // Ya cerrada: no se puede volver a cambiar.
    expect((await cambiar('cancelada')).status).toBe(409);
    expect((await cambiar('atendida', 'almacenero')).status).toBe(403);

    const { rows } = await pool.query('SELECT estado FROM reservas WHERE id = $1', [reservaId]);
    expect(rows[0].estado).toBe('atendida');
    const stock = await pool.query('SELECT stock FROM productos WHERE id = $1', [id]);
    expect(stock.rows[0].stock).toBe(4);

    const noExiste = await request(app)
      .patch('/reservas/2147483647/estado')
      .set('Authorization', autorizacion({ rol: 'admin' }))
      .send({ estado: 'cancelada' });
    expect(noExiste.status).toBe(404);
  });

  test('al atender queda como cliente y no se duplica; cancelar no crea cliente', async () => {
    const clientesConDni = async () =>
      (await pool.query('SELECT id, tipo_documento, nombre, telefono FROM clientes WHERE documento = $1', [dni])).rows;
    const cambiar = (reservaId, estado) =>
      request(app)
        .patch(`/reservas/${reservaId}/estado`)
        .set('Authorization', autorizacion({ rol: 'vendedor' }))
        .send({ estado });

    // Las reservas anteriores de esta prueba ya cerraron; ninguna creó cliente con este DNI
    // salvo la que se atendió en la prueba previa.
    const antes = await clientesConDni();
    expect(antes).toHaveLength(1);
    expect(antes[0]).toMatchObject({ tipo_documento: 'DNI', nombre, telefono: '987654321' });

    // Cancelar otra reserva no toca a los clientes.
    const { body: { id: aCancelar } } = await reservar(1);
    const cancelada = await cambiar(aCancelar, 'cancelada');
    expect(cancelada.body.cliente_id).toBeNull();
    expect(await clientesConDni()).toHaveLength(1);

    // Atender otra reserva con el mismo documento reutiliza al cliente.
    const { body: { id: aAtender } } = await reservar(1);
    const atendida = await cambiar(aAtender, 'atendida');
    expect(atendida.body.cliente_id).toBe(antes[0].id);
    expect(await clientesConDni()).toHaveLength(1);
  });
});
