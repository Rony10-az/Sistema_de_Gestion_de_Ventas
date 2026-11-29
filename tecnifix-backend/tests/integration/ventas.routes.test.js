// Requiere las tablas del modelo en la base de pruebas.

const request = require('supertest');
const app = require('../../src/app');
const pool = require('../../src/config/database');
const categorias = require('../../src/repositories/categorias.repository');
const productos = require('../../src/repositories/productos.repository');
const inventarioService = require('../../src/services/inventario.service');
const { autorizacion } = require('../helpers/token');

// Cierra las conexiones para que Jest pueda terminar.
afterAll(() => pool.end());

describe('rutas de ventas', () => {
  test('GET /ventas exige sesión', async () => {
    const res = await request(app).get('/ventas');
    expect(res.status).toBe(401);
  });

  test('GET /ventas con sesión devuelve un arreglo', async () => {
    const res = await request(app).get('/ventas').set('Authorization', autorizacion());
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});

describe('registrar ventas contra la base', () => {
  const marca = Date.now();
  let vendedorId;
  let auth;
  let ruc; // cliente con RUC
  let dni; // cliente con DNI
  let producto; // 118 con IGV: 100 + 18
  let escaso; // 59 con IGV: 50 + 9
  let alerta;

  const stockDe = async (p) => (await productos.obtenerPorId(p.id)).stock;
  const ventasDelVendedor = async () =>
    (await pool.query('SELECT COUNT(*)::int AS n FROM ventas WHERE vendedor_id = $1', [vendedorId]))
      .rows[0].n;
  const numeroDe = (serie) => Number(serie.split('-')[1]);
  const vender = (cuerpo, cabecera = auth) =>
    request(app).post('/ventas').set('Authorization', cabecera).send(cuerpo);
  const boleta = (items, extra = {}) => ({
    tipo_comprobante: 'boleta',
    metodo_pago: 'efectivo',
    items,
    ...extra,
  });

  async function crearCliente(tipo, documento, nombre) {
    const { rows } = await pool.query(
      `INSERT INTO clientes (tipo_documento, documento, nombre, direccion)
       VALUES ($1, $2, $3, 'Av. Prueba 1') RETURNING id`,
      [tipo, documento, nombre]
    );
    return rows[0].id;
  }

  beforeAll(async () => {
    // Las pruebas no envían correos: la alerta de stock mínimo se simula.
    alerta = jest.spyOn(inventarioService, 'avisarStockBajo').mockResolvedValue();

    const { rows } = await pool.query(
      `INSERT INTO usuarios (nombre, email, password_hash, rol)
       VALUES ('Vendedor de prueba', $1, 'sin-clave', 'vendedor') RETURNING id`,
      [`ventas${marca}@example.com`]
    );
    vendedorId = rows[0].id;
    auth = autorizacion({ id: vendedorId, rol: 'vendedor' });

    ruc = await crearCliente('RUC', `20${String(marca).slice(-9)}`, `Empresa ${marca}`);
    dni = await crearCliente('DNI', `7${String(marca).slice(-7)}`, `Persona ${marca}`);

    const categoria = await categorias.crear({ nombre: `Ventas ${marca}` });
    const nuevo = (sku, nombre, precio_venta, stock) =>
      productos
        .crear({
          sku: `${sku}-${marca}`,
          nombre,
          categoria_id: categoria.id,
          precio_compra: 10,
          precio_venta,
          stock_minimo: 0,
        })
        .then(async (p) => {
          await pool.query('UPDATE productos SET stock = $2 WHERE id = $1', [p.id, stock]);
          return p;
        });
    producto = await nuevo('VEN', 'Producto de venta', 118, 20);
    escaso = await nuevo('ESC', 'Producto escaso', 59, 1);
  });

  afterAll(async () => {
    alerta.mockRestore();
    // El detalle y los pagos se borran en cascada con la venta.
    await pool.query('DELETE FROM ventas WHERE vendedor_id = $1', [vendedorId]);
    await pool.query('DELETE FROM clientes WHERE id = ANY($1::int[])', [[ruc, dni]]);
  });

  test('sin sesión responde 401 y el almacenero 403', async () => {
    const cuerpo = boleta([{ producto_id: producto.id, cantidad: 1 }]);
    expect((await request(app).post('/ventas').send(cuerpo)).status).toBe(401);
    expect((await vender(cuerpo, autorizacion({ rol: 'almacenero' }))).status).toBe(403);
  });

  test('los datos inválidos responden 400 con campos', async () => {
    const res = await vender({ tipo_comprobante: 'factura', metodo_pago: 'tarjeta', items: [] });
    expect(res.status).toBe(400);
    expect(res.body.campos).toEqual(
      expect.objectContaining({
        cliente_id: expect.any(String),
        referencia_pago: expect.any(String),
        items: expect.any(String),
      })
    );
  });

  test('registra una boleta sin cliente: detalle, pago, stock y kardex', async () => {
    const antes = await stockDe(producto);
    const res = await vender(boleta([{ producto_id: producto.id, cantidad: 2 }]));

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      tipo_comprobante: 'boleta',
      cliente_id: null,
      cliente_nombre: null,
      vendedor_id: vendedorId,
      vendedor_nombre: 'Vendedor de prueba',
      subtotal: 200,
      igv: 36,
      total: 236,
      estado: 'pagada',
      metodo_pago: 'efectivo',
      motivo_anulacion: null,
      anulada_por: null,
      anulada_en: null,
    });
    expect(res.body.serie_numero).toMatch(/^B001-\d{6}$/);
    expect(res.body.items).toEqual([
      {
        producto_id: producto.id,
        sku: producto.sku,
        nombre: 'Producto de venta',
        cantidad: 2,
        precio_unitario: 100,
        subtotal: 200,
      },
    ]);

    expect(await stockDe(producto)).toBe(antes - 2);

    const { rows: kardex } = await pool.query(
      'SELECT tipo, cantidad, stock_resultante, referencia, usuario_id FROM movimientos_inventario WHERE referencia = $1',
      [`venta:${res.body.serie_numero}`]
    );
    expect(kardex).toEqual([
      {
        tipo: 'salida',
        cantidad: -2,
        stock_resultante: antes - 2,
        referencia: `venta:${res.body.serie_numero}`,
        usuario_id: vendedorId,
      },
    ]);

    const { rows: pagos } = await pool.query(
      'SELECT monto::float8 AS monto, metodo, estado, referencia FROM pagos WHERE venta_id = $1',
      [res.body.id]
    );
    expect(pagos).toEqual([{ monto: 236, metodo: 'efectivo', estado: 'aprobado', referencia: null }]);

    expect(alerta).toHaveBeenCalledWith([{ producto_id: producto.id, cantidad: 2 }]);
  });

  test('el correlativo de cada serie avanza de uno en uno, sin saltos', async () => {
    const items = [{ producto_id: producto.id, cantidad: 1 }];
    const primera = await vender(boleta(items));
    const segunda = await vender(boleta(items));
    expect(numeroDe(segunda.body.serie_numero)).toBe(numeroDe(primera.body.serie_numero) + 1);

    // Una venta que falla no consume número.
    const fallida = await vender(boleta([{ producto_id: producto.id, cantidad: 100000 }]));
    expect(fallida.status).toBe(409);
    const tercera = await vender(boleta(items));
    expect(numeroDe(tercera.body.serie_numero)).toBe(numeroDe(segunda.body.serie_numero) + 1);
  });

  test('registra una factura para un cliente con RUC', async () => {
    const res = await vender({
      cliente_id: ruc,
      tipo_comprobante: 'factura',
      metodo_pago: 'yape',
      items: [{ producto_id: producto.id, cantidad: 1 }],
    });
    expect(res.status).toBe(201);
    expect(res.body.serie_numero).toMatch(/^F001-\d{6}$/);
    expect(res.body).toMatchObject({
      tipo_comprobante: 'factura',
      cliente_id: ruc,
      cliente_nombre: `Empresa ${marca}`,
      metodo_pago: 'yape',
      total: 118,
    });
  });

  test('una factura exige un cliente con RUC', async () => {
    const cuerpo = (cliente_id) => ({
      cliente_id,
      tipo_comprobante: 'factura',
      metodo_pago: 'efectivo',
      items: [{ producto_id: producto.id, cantidad: 1 }],
    });
    const antes = await stockDe(producto);

    const conDni = await vender(cuerpo(dni));
    expect(conDni.status).toBe(400);
    expect(conDni.body).toEqual({ error: 'La factura exige un cliente con RUC' });
    expect((await vender(cuerpo(null))).status).toBe(400);

    expect(await stockDe(producto)).toBe(antes);
  });

  test('una boleta puede llevar un cliente con DNI', async () => {
    const res = await vender(
      boleta([{ producto_id: producto.id, cantidad: 1 }], { cliente_id: dni })
    );
    expect(res.status).toBe(201);
    expect(res.body.cliente_nombre).toBe(`Persona ${marca}`);
  });

  test('un cliente o un producto inexistente responden 404 y no guardan nada', async () => {
    const antes = await ventasDelVendedor();
    const items = [{ producto_id: producto.id, cantidad: 1 }];

    const cliente = await vender(boleta(items, { cliente_id: 2147483647 }));
    expect(cliente.status).toBe(404);
    expect(cliente.body).toEqual({ error: 'Cliente no encontrado' });

    const inexistente = await vender(boleta([{ producto_id: 2147483647, cantidad: 1 }]));
    expect(inexistente.status).toBe(404);

    expect(await ventasDelVendedor()).toBe(antes);
  });

  test('un producto desactivado responde 409', async () => {
    const desactivado = await productos.crear({
      sku: `OFF-${marca}`,
      nombre: 'Producto apagado',
      categoria_id: producto.categoria_id,
      precio_compra: 1,
      precio_venta: 5,
      stock_minimo: 0,
    });
    await pool.query('UPDATE productos SET stock = 5, activo = FALSE WHERE id = $1', [desactivado.id]);

    const res = await vender(boleta([{ producto_id: desactivado.id, cantidad: 1 }]));
    expect(res.status).toBe(409);
    expect(res.body).toEqual({ error: 'El producto Producto apagado está desactivado' });
  });

  test('sin stock responde 409 y no deja ni venta ni descuentos', async () => {
    const antesVentas = await ventasDelVendedor();
    const antesProducto = await stockDe(producto);

    // El primer producto alcanza y el segundo no: se deshace todo, incluso el primero.
    const res = await vender(
      boleta([
        { producto_id: producto.id, cantidad: 1 },
        { producto_id: escaso.id, cantidad: 2 },
      ])
    );

    expect(res.status).toBe(409);
    expect(res.body).toEqual({ error: 'Stock insuficiente para Producto escaso' });
    expect(await ventasDelVendedor()).toBe(antesVentas);
    expect(await stockDe(producto)).toBe(antesProducto);
    expect(await stockDe(escaso)).toBe(1);
  });

  test('la tarjeta rechazada responde 409 y no guarda nada; la aprobada guarda 4 dígitos', async () => {
    const items = [{ producto_id: producto.id, cantidad: 1 }];
    const antesVentas = await ventasDelVendedor();
    const antesStock = await stockDe(producto);

    const rechazada = await vender(
      boleta(items, { metodo_pago: 'tarjeta', referencia_pago: '4000000000000002' })
    );
    expect(rechazada.status).toBe(409);
    expect(rechazada.body).toEqual({ error: 'Pago rechazado' });
    expect(await ventasDelVendedor()).toBe(antesVentas);
    expect(await stockDe(producto)).toBe(antesStock);

    const aprobada = await vender(
      boleta(items, { metodo_pago: 'tarjeta', referencia_pago: '4111111111111111' })
    );
    expect(aprobada.status).toBe(201);
    expect(aprobada.body.metodo_pago).toBe('tarjeta');
    expect(JSON.stringify(aprobada.body)).not.toContain('4111111111111111');

    const { rows } = await pool.query('SELECT referencia FROM pagos WHERE venta_id = $1', [
      aprobada.body.id,
    ]);
    expect(rows).toEqual([{ referencia: '1111' }]);
  });

  test('dos ventas simultáneas no venden la misma última unidad', async () => {
    const intento = () => vender(boleta([{ producto_id: escaso.id, cantidad: 1 }]));
    const [a, b] = await Promise.all([intento(), intento()]);

    expect([a.status, b.status].sort()).toEqual([201, 409]);
    expect(await stockDe(escaso)).toBe(0);
  });

  test('el vendedor solo recibe sus ventas', async () => {
    const otro = autorizacion({ id: 2147483647, rol: 'vendedor' });
    const creada = await vender(boleta([{ producto_id: producto.id, cantidad: 1 }]));
    expect(creada.status).toBe(201);

    const propias = await request(app).get('/ventas').set('Authorization', auth);
    expect(propias.body.map((v) => v.id)).toContain(creada.body.id);
    expect(propias.body.every((v) => v.vendedor_id === vendedorId)).toBe(true);

    const ajenas = await request(app).get('/ventas').set('Authorization', otro);
    expect(ajenas.body).toEqual([]);
    const detalle = await request(app).get(`/ventas/${creada.body.id}`).set('Authorization', otro);
    expect(detalle.status).toBe(404);
  });
});
