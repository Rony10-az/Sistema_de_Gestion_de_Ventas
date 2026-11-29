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

  test('GET /ventas con sesión devuelve el listado paginado', async () => {
    const res = await request(app).get('/ventas').set('Authorization', autorizacion());
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      data: expect.any(Array),
      total: expect.any(Number),
      pagina: 1,
      limite: 10,
    });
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
    expect(propias.body.data.map((v) => v.id)).toContain(creada.body.id);
    expect(propias.body.data.every((v) => v.vendedor_id === vendedorId)).toBe(true);

    const ajenas = await request(app).get('/ventas').set('Authorization', otro);
    expect(ajenas.body).toEqual({ data: [], total: 0, pagina: 1, limite: 10 });
    const detalle = await request(app).get(`/ventas/${creada.body.id}`).set('Authorization', otro);
    expect(detalle.status).toBe(404);
  });
});

describe('historial y detalle de ventas contra la base', () => {
  const marca = Date.now();
  const admin = autorizacion({ rol: 'admin' });
  let usuarios; // [vendedor del historial, otro vendedor]
  let auth; // sesión del vendedor del historial
  let otroAuth;
  let cliente;
  let producto;
  let v1; // boleta sin cliente: 9 de marzo 23:30 en Lima (10 de marzo 04:30 UTC)
  let v2; // boleta con cliente: 10 de marzo 00:30 en Lima (05:30 UTC)
  let v3; // anulada: 15 de marzo
  let ajena; // venta del otro vendedor
  let alerta;

  const listar = (consulta = '', cabecera = auth) =>
    request(app).get(`/ventas${consulta}`).set('Authorization', cabecera);
  const ids = (res) => res.body.data.map((v) => v.id);
  const vender = async (cabecera, extra = {}) => {
    const res = await request(app)
      .post('/ventas')
      .set('Authorization', cabecera)
      .send({
        tipo_comprobante: 'boleta',
        metodo_pago: 'efectivo',
        items: [{ producto_id: producto.id, cantidad: 1 }],
        ...extra,
      });
    expect(res.status).toBe(201);
    return res.body;
  };
  const conFecha = (id, fecha, estado = 'pagada') =>
    pool.query('UPDATE ventas SET fecha = $2, estado = $3 WHERE id = $1', [id, fecha, estado]);

  beforeAll(async () => {
    alerta = jest.spyOn(inventarioService, 'avisarStockBajo').mockResolvedValue();

    const { rows } = await pool.query(
      `INSERT INTO usuarios (nombre, email, password_hash, rol)
       VALUES ('Vendedor historial', $1, 'sin-clave', 'vendedor'),
              ('Otro vendedor', $2, 'sin-clave', 'vendedor')
       RETURNING id`,
      [`historial${marca}@example.com`, `otro${marca}@example.com`]
    );
    usuarios = rows.map((fila) => fila.id);
    auth = autorizacion({ id: usuarios[0], rol: 'vendedor' });
    otroAuth = autorizacion({ id: usuarios[1], rol: 'vendedor' });

    const clienteFila = await pool.query(
      `INSERT INTO clientes (tipo_documento, documento, nombre)
       VALUES ('DNI', $1, $2) RETURNING id, documento, nombre`,
      [`6${String(marca).slice(-7)}`, `Zulema ${marca}`]
    );
    cliente = clienteFila.rows[0];

    const categoria = await categorias.crear({ nombre: `Historial ${marca}` });
    producto = await productos.crear({
      sku: `HIS-${marca}`,
      nombre: 'Producto del historial',
      categoria_id: categoria.id,
      precio_compra: 10,
      precio_venta: 118,
      stock_minimo: 0,
    });
    await pool.query('UPDATE productos SET stock = 100 WHERE id = $1', [producto.id]);

    v1 = await vender(auth);
    v2 = await vender(auth, { cliente_id: cliente.id, metodo_pago: 'yape' });
    v3 = await vender(auth);
    ajena = await vender(otroAuth);
    await conFecha(v1.id, '2026-03-10T04:30:00Z');
    await conFecha(v2.id, '2026-03-10T05:30:00Z');
    await conFecha(v3.id, '2026-03-15T15:00:00Z', 'anulada');
  });

  afterAll(async () => {
    alerta.mockRestore();
    await pool.query('DELETE FROM ventas WHERE vendedor_id = ANY($1::int[])', [usuarios]);
    await pool.query('DELETE FROM clientes WHERE id = $1', [cliente.id]);
  });

  test('lista las ventas del vendedor, de la más reciente a la más antigua, sin las líneas', async () => {
    const res = await listar();
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ total: 3, pagina: 1, limite: 10 });
    expect(ids(res)).toEqual([v3.id, v2.id, v1.id]);

    const [anulada, conCliente, sinCliente] = res.body.data;
    expect(anulada.estado).toBe('anulada');
    expect(conCliente).toEqual({
      id: v2.id,
      serie_numero: v2.serie_numero,
      tipo_comprobante: 'boleta',
      cliente_id: cliente.id,
      cliente_nombre: cliente.nombre,
      vendedor_id: usuarios[0],
      vendedor_nombre: 'Vendedor historial',
      subtotal: 100,
      igv: 18,
      total: 118,
      estado: 'pagada',
      metodo_pago: 'yape',
      fecha: '2026-03-10T05:30:00.000Z',
      motivo_anulacion: null,
      anulada_por: null,
      anulada_en: null,
    });
    expect(sinCliente).toMatchObject({ cliente_id: null, cliente_nombre: null, metodo_pago: 'efectivo' });
  });

  test('pagina el listado', async () => {
    const segunda = await listar('?limite=2&pagina=2');
    expect(segunda.body).toMatchObject({ total: 3, pagina: 2, limite: 2 });
    expect(ids(segunda)).toEqual([v1.id]);

    const vacia = await listar('?limite=2&pagina=5');
    expect(vacia.body.data).toEqual([]);
    expect(vacia.body.total).toBe(3);
  });

  test('las fechas son días de Lima y ambas se incluyen', async () => {
    // v1 es del 9 de marzo en Lima aunque en UTC ya sea el 10.
    expect(ids(await listar('?desde=2026-03-10&hasta=2026-03-10'))).toEqual([v2.id]);
    expect(ids(await listar('?desde=2026-03-09&hasta=2026-03-09'))).toEqual([v1.id]);
    expect(ids(await listar('?desde=2026-03-09&hasta=2026-03-10'))).toEqual([v2.id, v1.id]);
    expect(ids(await listar('?desde=2026-03-11'))).toEqual([v3.id]);
    expect(ids(await listar('?hasta=2026-03-14'))).toEqual([v2.id, v1.id]);
    expect(ids(await listar('?desde=2026-04-01'))).toEqual([]);
  });

  test('filtra por estado y un estado desconocido se ignora', async () => {
    expect(ids(await listar('?estado=anulada'))).toEqual([v3.id]);
    expect(ids(await listar('?estado=pagada'))).toEqual([v2.id, v1.id]);
    expect(ids(await listar('?estado=otro'))).toHaveLength(3);
  });

  test('busca por serie, por nombre y por documento del cliente', async () => {
    expect(ids(await listar(`?buscar=${v1.serie_numero.toLowerCase()}`))).toEqual([v1.id]);
    expect(ids(await listar(`?buscar=zulema%20${marca}`))).toEqual([v2.id]);
    expect(ids(await listar(`?buscar=${cliente.documento}`))).toEqual([v2.id]);
    expect(ids(await listar('?buscar=noexiste-xyz'))).toEqual([]);
  });

  test('los comodines de la búsqueda se toman literalmente', async () => {
    expect(ids(await listar('?buscar=%25'))).toEqual([]);
    expect(ids(await listar('?buscar=_'))).toEqual([]);
  });

  test('los filtros mal escritos se ignoran', async () => {
    expect(ids(await listar('?desde=2026-13-45&hasta=ayer&limite=0'))).toHaveLength(3);
  });

  test('el admin ve las ventas de todos y el vendedor solo las suyas', async () => {
    const todas = await listar(`?buscar=${ajena.serie_numero}`, admin);
    expect(ids(todas)).toEqual([ajena.id]);
    expect(todas.body.data[0].vendedor_id).toBe(usuarios[1]);

    expect(ids(await listar(`?buscar=${ajena.serie_numero}`))).toEqual([]);
    expect(ids(await listar('', otroAuth))).toEqual([ajena.id]);
  });

  test('el detalle trae el cliente, el pago y las líneas', async () => {
    const res = await request(app).get(`/ventas/${v2.id}`).set('Authorization', auth);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      id: v2.id,
      serie_numero: v2.serie_numero,
      cliente_nombre: cliente.nombre,
      vendedor_nombre: 'Vendedor historial',
      subtotal: 100,
      igv: 18,
      total: 118,
      metodo_pago: 'yape',
      estado: 'pagada',
    });
    expect(res.body.items).toEqual([
      {
        producto_id: producto.id,
        sku: producto.sku,
        nombre: 'Producto del historial',
        cantidad: 1,
        precio_unitario: 100,
        subtotal: 100,
      },
    ]);
  });

  test('el admin abre cualquier venta; una ajena o inexistente responde 404 al vendedor', async () => {
    const comoAdmin = await request(app).get(`/ventas/${v1.id}`).set('Authorization', admin);
    expect(comoAdmin.status).toBe(200);

    const ajenaDelOtro = await request(app).get(`/ventas/${v1.id}`).set('Authorization', otroAuth);
    expect(ajenaDelOtro.status).toBe(404);
    expect(ajenaDelOtro.body).toEqual({ error: 'Venta no encontrada' });

    const inexistente = await request(app).get('/ventas/2147483647').set('Authorization', admin);
    expect(inexistente.status).toBe(404);
  });

  test('un id inválido responde 400', async () => {
    const res = await request(app).get('/ventas/abc').set('Authorization', admin);
    expect(res.status).toBe(400);
    expect(res.body.campos).toHaveProperty('id');
  });
});

describe('anulación de ventas contra la base', () => {
  const marca = Date.now();
  let adminId;
  let vendedorId;
  let admin;
  let vendedor;
  let producto;
  let alerta;

  const stockDe = async () => (await productos.obtenerPorId(producto.id)).stock;
  const vender = async (cantidad = 3, extra = {}) => {
    const res = await request(app)
      .post('/ventas')
      .set('Authorization', vendedor)
      .send({
        tipo_comprobante: 'boleta',
        metodo_pago: 'efectivo',
        items: [{ producto_id: producto.id, cantidad }],
        ...extra,
      });
    expect(res.status).toBe(201);
    return res.body;
  };
  const anular = (id, cuerpo, cabecera = admin) => {
    const peticion = request(app).patch(`/ventas/${id}/anular`).set('Authorization', cabecera);
    return cuerpo === undefined ? peticion : peticion.send(cuerpo);
  };

  beforeAll(async () => {
    alerta = jest.spyOn(inventarioService, 'avisarStockBajo').mockResolvedValue();

    const { rows } = await pool.query(
      `INSERT INTO usuarios (nombre, email, password_hash, rol)
       VALUES ('Admin de anulación', $1, 'sin-clave', 'admin'),
              ('Vendedor de anulación', $2, 'sin-clave', 'vendedor')
       RETURNING id`,
      [`anula-admin${marca}@example.com`, `anula-vende${marca}@example.com`]
    );
    [adminId, vendedorId] = rows.map((fila) => fila.id);
    admin = autorizacion({ id: adminId, rol: 'admin' });
    vendedor = autorizacion({ id: vendedorId, rol: 'vendedor' });

    const categoria = await categorias.crear({ nombre: `Anulación ${marca}` });
    producto = await productos.crear({
      sku: `ANU-${marca}`,
      nombre: 'Producto de anulación',
      categoria_id: categoria.id,
      precio_compra: 10,
      precio_venta: 118,
      stock_minimo: 0,
    });
    await pool.query('UPDATE productos SET stock = 50 WHERE id = $1', [producto.id]);
  });

  afterAll(async () => {
    alerta.mockRestore();
    await pool.query('DELETE FROM ventas WHERE vendedor_id = $1', [vendedorId]);
  });

  test('sin sesión responde 401 y solo el admin puede anular', async () => {
    const venta = await vender(1);
    expect((await request(app).patch(`/ventas/${venta.id}/anular`)).status).toBe(401);
    expect((await anular(venta.id, {}, vendedor)).status).toBe(403);
    expect((await anular(venta.id, {}, autorizacion({ rol: 'almacenero' }))).status).toBe(403);

    const intacta = await request(app).get(`/ventas/${venta.id}`).set('Authorization', admin);
    expect(intacta.body.estado).toBe('pagada');
  });

  test('anula la venta: devuelve el stock, anota el kardex y anula el pago', async () => {
    const antes = await stockDe();
    const venta = await vender(3, { metodo_pago: 'yape' });
    expect(await stockDe()).toBe(antes - 3);

    const res = await anular(venta.id, { motivo: 'El cliente devolvió el producto' });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      id: venta.id,
      serie_numero: venta.serie_numero,
      estado: 'anulada',
      motivo_anulacion: 'El cliente devolvió el producto',
      anulada_por: adminId,
      total: 354,
      metodo_pago: 'yape',
    });
    expect(Date.parse(res.body.anulada_en)).not.toBeNaN();
    expect(res.body.items).toHaveLength(1);

    expect(await stockDe()).toBe(antes);

    const { rows: kardex } = await pool.query(
      `SELECT tipo, cantidad, stock_resultante, motivo, usuario_id
       FROM movimientos_inventario WHERE referencia = $1 ORDER BY id`,
      [`venta:${venta.serie_numero}`]
    );
    expect(kardex).toEqual([
      { tipo: 'salida', cantidad: -3, stock_resultante: antes - 3, motivo: null, usuario_id: vendedorId },
      {
        tipo: 'entrada',
        cantidad: 3,
        stock_resultante: antes,
        motivo: 'Anulación de venta',
        usuario_id: adminId,
      },
    ]);

    const { rows: pagos } = await pool.query('SELECT estado FROM pagos WHERE venta_id = $1', [venta.id]);
    expect(pagos).toEqual([{ estado: 'anulado' }]);
  });

  test('el motivo es opcional y la venta anulada aparece en el historial', async () => {
    const venta = await vender(1);
    const res = await anular(venta.id);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ estado: 'anulada', motivo_anulacion: null, anulada_por: adminId });

    const lista = await request(app)
      .get(`/ventas?estado=anulada&buscar=${venta.serie_numero}`)
      .set('Authorization', vendedor);
    expect(lista.body.data.map((v) => v.id)).toEqual([venta.id]);
  });

  test('una venta ya anulada responde 409 y no devuelve el stock dos veces', async () => {
    const venta = await vender(2);
    expect((await anular(venta.id, {})).status).toBe(200);
    const stock = await stockDe();

    const otra = await anular(venta.id, { motivo: 'Segundo intento' });
    expect(otra.status).toBe(409);
    expect(otra.body).toEqual({ error: 'La venta ya está anulada' });
    expect(await stockDe()).toBe(stock);

    const detalle = await request(app).get(`/ventas/${venta.id}`).set('Authorization', admin);
    expect(detalle.body.motivo_anulacion).toBeNull();
  });

  test('dos anulaciones simultáneas devuelven el stock una sola vez', async () => {
    const venta = await vender(4);
    const antes = await stockDe();

    const [a, b] = await Promise.all([anular(venta.id, {}), anular(venta.id, {})]);

    expect([a.status, b.status].sort()).toEqual([200, 409]);
    expect(await stockDe()).toBe(antes + 4);
  });

  test('devuelve el stock aunque el producto se haya desactivado después', async () => {
    const venta = await vender(5);
    const antes = await stockDe();
    await pool.query('UPDATE productos SET activo = FALSE WHERE id = $1', [producto.id]);

    try {
      expect((await anular(venta.id, {})).status).toBe(200);
      expect(await stockDe()).toBe(antes + 5);
    } finally {
      await pool.query('UPDATE productos SET activo = TRUE WHERE id = $1', [producto.id]);
    }
  });

  test('una venta inexistente responde 404 y un id o motivo inválido, 400', async () => {
    const inexistente = await anular(2147483647, {});
    expect(inexistente.status).toBe(404);
    expect(inexistente.body).toEqual({ error: 'Venta no encontrada' });

    const venta = await vender(1);
    const corto = await anular(venta.id, { motivo: 'no' });
    expect(corto.status).toBe(400);
    expect(corto.body.campos).toHaveProperty('motivo');
    expect((await anular('abc', {})).status).toBe(400);

    const intacta = await request(app).get(`/ventas/${venta.id}`).set('Authorization', admin);
    expect(intacta.body.estado).toBe('pagada');
  });
});
