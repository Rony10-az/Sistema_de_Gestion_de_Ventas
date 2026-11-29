// Requiere las tablas del modelo en la base de pruebas.
// Las ventas de prueba llevan fechas de mayo de 2031 para no mezclarse con las de otras
// pruebas, que corren en paralelo sobre la misma base.

const request = require('supertest');
const app = require('../../src/app');
const pool = require('../../src/config/database');
const categorias = require('../../src/repositories/categorias.repository');
const productos = require('../../src/repositories/productos.repository');
const inventarioService = require('../../src/services/inventario.service');
const { autorizacion } = require('../helpers/token');

// Cierra las conexiones para que Jest pueda terminar.
afterAll(() => pool.end());

describe('reportes contra la base', () => {
  const marca = Date.now();
  const admin = autorizacion({ rol: 'admin' });
  let v1;
  let v2;
  let auth1;
  let auth2;
  let p1; // 118 con IGV: 100 + 18
  let p2; // 59 con IGV: 50 + 9
  let alerta;

  const pedir = (ruta, cabecera = admin) => request(app).get(`/reportes${ruta}`).set('Authorization', cabecera);
  const RANGO = 'desde=2031-05-09&hasta=2031-05-12';

  const vender = async (cabecera, items) => {
    const res = await request(app)
      .post('/ventas')
      .set('Authorization', cabecera)
      .send({
        tipo_comprobante: 'boleta',
        metodo_pago: 'efectivo',
        items: items.map(([producto, cantidad]) => ({ producto_id: producto.id, cantidad })),
      });
    expect(res.status).toBe(201);
    return res.body.id;
  };
  const conFecha = (id, fecha, estado = 'pagada') =>
    pool.query('UPDATE ventas SET fecha = $2, estado = $3 WHERE id = $1', [id, fecha, estado]);

  beforeAll(async () => {
    alerta = jest.spyOn(inventarioService, 'avisarStockBajo').mockResolvedValue();

    const { rows } = await pool.query(
      `INSERT INTO usuarios (nombre, email, password_hash, rol)
       VALUES ('Vendedor uno', $1, 'sin-clave', 'vendedor'),
              ('Vendedor dos', $2, 'sin-clave', 'vendedor')
       RETURNING id`,
      [`reportes1-${marca}@example.com`, `reportes2-${marca}@example.com`]
    );
    [v1, v2] = rows.map((fila) => fila.id);
    auth1 = autorizacion({ id: v1, rol: 'vendedor' });
    auth2 = autorizacion({ id: v2, rol: 'vendedor' });

    const categoria = await categorias.crear({ nombre: `Reportes ${marca}` });
    const nuevo = async (sku, nombre, precio_venta) => {
      const producto = await productos.crear({
        sku: `${sku}-${marca}`,
        nombre,
        categoria_id: categoria.id,
        precio_compra: 10,
        precio_venta,
        stock_minimo: 0,
      });
      await pool.query('UPDATE productos SET stock = 100 WHERE id = $1', [producto.id]);
      return producto;
    };
    p1 = await nuevo('RE1', 'Producto uno', 118);
    p2 = await nuevo('RE2', 'Producto dos', 59);

    // Fechas en hora de Lima (UTC-5):
    const s1 = await vender(auth1, [[p1, 2]]); //          236 · 9 de mayo, 23:30
    const s2 = await vender(auth1, [[p1, 1], [p2, 2]]); // 236 · 10 de mayo, 10:00
    const s3 = await vender(auth2, [[p2, 1]]); //           59 · 10 de mayo, 15:00
    const s4 = await vender(auth1, [[p1, 3]]); //          354 · 11 de mayo, anulada
    const s5 = await vender(auth2, [[p1, 1]]); //          118 · 12 de mayo
    await conFecha(s1, '2031-05-10T04:30:00Z');
    await conFecha(s2, '2031-05-10T15:00:00Z');
    await conFecha(s3, '2031-05-10T20:00:00Z');
    await conFecha(s4, '2031-05-11T15:00:00Z', 'anulada');
    await conFecha(s5, '2031-05-12T15:00:00Z');
  });

  afterAll(async () => {
    alerta.mockRestore();
    await pool.query('DELETE FROM ventas WHERE vendedor_id = ANY($1::int[])', [[v1, v2]]);
  });

  describe('resumen', () => {
    test('exige sesión y el almacenero no accede', async () => {
      expect((await request(app).get('/reportes/resumen')).status).toBe(401);
      expect((await pedir('/resumen', autorizacion({ rol: 'almacenero' }))).status).toBe(403);
    });

    test('el admin recibe los totales, los días y los vendedores; las anuladas no cuentan', async () => {
      const res = await pedir(`/resumen?${RANGO}`);

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        desde: '2031-05-09',
        hasta: '2031-05-12',
        total_vendido: 649,
        numero_ventas: 4,
        ticket_promedio: 162.25,
        ventas_por_dia: [
          { periodo: '2031-05-09', cantidad: 1, total: 236 },
          { periodo: '2031-05-10', cantidad: 2, total: 295 },
          { periodo: '2031-05-11', cantidad: 0, total: 0 },
          { periodo: '2031-05-12', cantidad: 1, total: 118 },
        ],
        ventas_por_vendedor: [
          { vendedor_id: v1, vendedor_nombre: 'Vendedor uno', cantidad: 2, total: 472 },
          { vendedor_id: v2, vendedor_nombre: 'Vendedor dos', cantidad: 2, total: 177 },
        ],
      });
    });

    test('los días son de Lima: una venta de las 23:30 cuenta en su día, no en el de UTC', async () => {
      const res = await pedir('/resumen?desde=2031-05-10&hasta=2031-05-10');
      expect(res.body).toMatchObject({ numero_ventas: 2, total_vendido: 295 });
      expect(res.body.ventas_por_dia).toEqual([{ periodo: '2031-05-10', cantidad: 2, total: 295 }]);

      const antes = await pedir('/resumen?desde=2031-05-09&hasta=2031-05-09');
      expect(antes.body).toMatchObject({ numero_ventas: 1, total_vendido: 236 });
    });

    test('el vendedor solo ve sus propias ventas', async () => {
      const uno = await pedir(`/resumen?${RANGO}`, auth1);
      expect(uno.body).toMatchObject({ total_vendido: 472, numero_ventas: 2, ticket_promedio: 236 });
      expect(uno.body.ventas_por_vendedor).toEqual([
        { vendedor_id: v1, vendedor_nombre: 'Vendedor uno', cantidad: 2, total: 472 },
      ]);

      const dos = await pedir(`/resumen?${RANGO}`, auth2);
      expect(dos.body).toMatchObject({ total_vendido: 177, numero_ventas: 2 });
      expect(dos.body.ventas_por_vendedor.map((v) => v.vendedor_id)).toEqual([v2]);
    });

    test('un rango sin ventas responde ceros y todos los días', async () => {
      const res = await pedir('/resumen?desde=2031-06-01&hasta=2031-06-03');
      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ total_vendido: 0, numero_ventas: 0, ticket_promedio: 0 });
      expect(res.body.ventas_por_dia).toHaveLength(3);
      expect(res.body.ventas_por_dia.every((d) => d.cantidad === 0 && d.total === 0)).toBe(true);
      expect(res.body.ventas_por_vendedor).toEqual([]);
    });

    test('sin fechas usa los últimos 30 días hasta hoy', async () => {
      const res = await pedir('/resumen');
      expect(res.status).toBe(200);
      expect(res.body.ventas_por_dia).toHaveLength(30);
      expect(res.body.ventas_por_dia.at(-1).periodo).toBe(res.body.hasta);
      expect(res.body.ventas_por_dia[0].periodo).toBe(res.body.desde);
      expect(res.body.hasta).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });

    test('un rango inválido responde 400 y una fecha mal escrita se ignora', async () => {
      const al_reves = await pedir('/resumen?desde=2031-05-12&hasta=2031-05-09');
      expect(al_reves.status).toBe(400);
      expect(al_reves.body).toEqual({ error: 'La fecha inicial no puede ser posterior a la final' });

      const largo = await pedir('/resumen?desde=2020-01-01&hasta=2031-05-09');
      expect(largo.status).toBe(400);
      expect(largo.body).toEqual({ error: 'El rango no puede pasar de 366 días' });

      const ignorada = await pedir('/resumen?desde=2031-13-45&hasta=ayer');
      expect(ignorada.status).toBe(200);
      expect(ignorada.body.ventas_por_dia).toHaveLength(30);
    });
  });

  describe('productos más vendidos', () => {
    test('exige sesión; el vendedor y el almacenero reciben 403', async () => {
      expect((await request(app).get('/reportes/productos-mas-vendidos')).status).toBe(401);
      expect((await pedir('/productos-mas-vendidos', auth1)).status).toBe(403);
      expect((await pedir('/productos-mas-vendidos', autorizacion({ rol: 'almacenero' }))).status).toBe(403);
    });

    test('ordena por unidades vendidas, con el importe sin IGV, sin contar las anuladas', async () => {
      const res = await pedir(`/productos-mas-vendidos?${RANGO}`);

      expect(res.status).toBe(200);
      // Producto uno: 2 + 1 + 1 unidades (las 3 de la anulada no cuentan). Producto dos: 2 + 1.
      expect(res.body).toEqual([
        { producto_id: p1.id, sku: p1.sku, nombre: 'Producto uno', unidades: 4, subtotal: 400 },
        { producto_id: p2.id, sku: p2.sku, nombre: 'Producto dos', unidades: 3, subtotal: 150 },
      ]);
    });

    test('respeta el límite y el rango de fechas', async () => {
      const uno = await pedir(`/productos-mas-vendidos?${RANGO}&limite=1`);
      expect(uno.body.map((p) => p.producto_id)).toEqual([p1.id]);

      // El 10 de mayo: s2 (1 × p1, 2 × p2) y s3 (1 × p2).
      const dia = await pedir('/productos-mas-vendidos?desde=2031-05-10&hasta=2031-05-10');
      expect(dia.body.map((p) => [p.producto_id, p.unidades])).toEqual([
        [p2.id, 3],
        [p1.id, 1],
      ]);

      const vacio = await pedir('/productos-mas-vendidos?desde=2031-06-01&hasta=2031-06-03');
      expect(vacio.body).toEqual([]);
    });

    test('un límite o un rango inválido', async () => {
      const limite = await pedir(`/productos-mas-vendidos?${RANGO}&limite=0`);
      expect(limite.status).toBe(200);
      expect(limite.body).toHaveLength(2); // limite=0 toma el valor por defecto (5)

      const rango = await pedir('/productos-mas-vendidos?desde=2031-05-12&hasta=2031-05-09');
      expect(rango.status).toBe(400);
    });
  });
});
