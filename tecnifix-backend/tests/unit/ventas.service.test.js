jest.mock('../../src/repositories/ventas.repository');
jest.mock('../../src/repositories/pagos.repository');
jest.mock('../../src/repositories/clientes.repository');
jest.mock('../../src/repositories/productos.repository');
jest.mock('../../src/repositories/inventario.repository');
jest.mock('../../src/services/inventario.service');
const repository = require('../../src/repositories/ventas.repository');
const pagosRepository = require('../../src/repositories/pagos.repository');
const clientesRepository = require('../../src/repositories/clientes.repository');
const productosRepository = require('../../src/repositories/productos.repository');
const inventarioRepository = require('../../src/repositories/inventario.repository');
const inventarioService = require('../../src/services/inventario.service');
const service = require('../../src/services/ventas.service');

const client = { nombre: 'client de la transacción' };
const vendedor = { id: 7, rol: 'vendedor' };

describe('ventas.service', () => {
  test('obtenerPorId falla si la venta no existe', async () => {
    repository.obtenerDetalle.mockResolvedValue(undefined);
    await expect(service.obtenerPorId(999, { id: 1, rol: 'admin' })).rejects.toThrow(
      'Venta no encontrada'
    );
  });

  describe('listar', () => {
    const consulta = { pagina: 1, limite: 10, buscar: '', desde: '', hasta: '', estado: '' };

    beforeEach(() => {
      repository.listar.mockReset();
      repository.listar.mockResolvedValue({ filas: [{ id: 1 }], total: 31 });
    });

    test('el admin lista todas las ventas y el vendedor solo las suyas', async () => {
      await service.listar(consulta, { id: 1, rol: 'admin' });
      await service.listar(consulta, { id: 7, rol: 'vendedor' });
      expect(repository.listar.mock.calls.map(([filtros]) => filtros.vendedorId)).toEqual([null, 7]);
    });

    test('responde con el formato paginado y calcula el desplazamiento', async () => {
      const filtros = { ...consulta, pagina: 3, limite: 5, buscar: 'ana', estado: 'pagada' };
      const resultado = await service.listar(filtros, { id: 1, rol: 'admin' });

      expect(resultado).toEqual({ data: [{ id: 1 }], total: 31, pagina: 3, limite: 5 });
      expect(repository.listar).toHaveBeenCalledWith({
        vendedorId: null,
        buscar: 'ana',
        desde: '',
        hasta: '',
        estado: 'pagada',
        limite: 5,
        desplazamiento: 10,
      });
    });
  });

  test('un vendedor no puede ver la venta de otro', async () => {
    repository.obtenerDetalle.mockResolvedValue({ id: 4, vendedor_id: 8 });
    await expect(service.obtenerPorId(4, { id: 7, rol: 'vendedor' })).rejects.toMatchObject({
      status: 404,
    });
    await expect(service.obtenerPorId(4, { id: 8, rol: 'vendedor' })).resolves.toMatchObject({ id: 4 });
    await expect(service.obtenerPorId(4, { id: 1, rol: 'admin' })).resolves.toMatchObject({ id: 4 });
  });

  describe('calcularMontos', () => {
    test('el precio incluye IGV: las líneas van sin IGV y subtotal + igv = total', () => {
      const montos = service.calcularMontos([
        { producto_id: 1, cantidad: 2, precio_venta: 189.9 },
        { producto_id: 2, cantidad: 1, precio_venta: 59.9 },
      ]);
      expect(montos).toEqual({
        detalle: [
          { producto_id: 1, cantidad: 2, precio_unitario: 160.93, subtotal: 321.86 },
          { producto_id: 2, cantidad: 1, precio_unitario: 50.76, subtotal: 50.76 },
        ],
        subtotal: 372.62,
        igv: 67.08,
        total: 439.7,
      });
    });

    test('con un precio exacto el IGV es el 18 %', () => {
      const montos = service.calcularMontos([{ producto_id: 1, cantidad: 2, precio_venta: 118 }]);
      expect(montos).toMatchObject({ subtotal: 200, igv: 36, total: 236 });
    });

    test('la suma de las líneas es el subtotal y subtotal + igv es el total, sin errores de decimales', () => {
      const lineas = [
        { producto_id: 1, cantidad: 7, precio_venta: 0.1 },
        { producto_id: 2, cantidad: 3, precio_venta: 19.99 },
        { producto_id: 3, cantidad: 20, precio_venta: 110 },
      ];
      const { detalle, subtotal, igv, total } = service.calcularMontos(lineas);
      const centimos = (n) => Math.round(n * 100);
      expect(centimos(subtotal)).toBe(detalle.reduce((s, l) => s + centimos(l.subtotal), 0));
      expect(centimos(subtotal) + centimos(igv)).toBe(centimos(total));
      expect(igv).toBeGreaterThanOrEqual(0);
    });
  });

  describe('crear', () => {
    const boleta = {
      cliente_id: null,
      tipo_comprobante: 'boleta',
      metodo_pago: 'efectivo',
      items: [
        { producto_id: 5, cantidad: 2 },
        { producto_id: 3, cantidad: 1 },
      ],
    };
    const productos = [
      { id: 3, nombre: 'Mouse', precio_venta: 59.9, stock: 10, activo: true },
      { id: 5, nombre: 'Teclado', precio_venta: 118, stock: 10, activo: true },
    ];

    beforeEach(() => {
      jest.resetAllMocks();
      inventarioRepository.enTransaccion.mockImplementation((operacion) => operacion(client));
      productosRepository.bloquearPorIds.mockResolvedValue(productos);
      repository.siguienteNumero.mockResolvedValue('B001-000142');
      repository.insertar.mockResolvedValue(50);
      repository.obtenerDetalle.mockResolvedValue({ id: 50 });
      clientesRepository.obtenerPorId.mockResolvedValue({ id: 2, tipo_documento: 'RUC' });
    });

    test('guarda venta, detalle, pago y salidas con el client de la transacción', async () => {
      const venta = await service.crear(boleta, vendedor);

      expect(venta).toEqual({ id: 50 });
      // Los productos se bloquean y se procesan ordenados por id.
      expect(productosRepository.bloquearPorIds).toHaveBeenCalledWith(client, [3, 5]);
      expect(repository.siguienteNumero).toHaveBeenCalledWith(client, 'boleta');
      expect(repository.insertar).toHaveBeenCalledWith(client, {
        serie_numero: 'B001-000142',
        tipo_comprobante: 'boleta',
        cliente_id: null,
        vendedor_id: 7,
        subtotal: 250.76, // 50,76 + 2 × 100
        igv: 45.14,
        total: 295.9, // 59,90 + 2 × 118
      });
      expect(repository.insertarDetalle.mock.calls).toEqual([
        [client, 50, { producto_id: 3, cantidad: 1, precio_unitario: 50.76, subtotal: 50.76 }],
        [client, 50, { producto_id: 5, cantidad: 2, precio_unitario: 100, subtotal: 200 }],
      ]);
      expect(pagosRepository.insertar).toHaveBeenCalledWith(client, {
        venta_id: 50,
        monto: 295.9,
        metodo: 'efectivo',
        referencia: null,
      });
      expect(inventarioService.registrarSalida.mock.calls).toEqual([
        [client, { producto_id: 3, cantidad: 1, referencia: 'venta:B001-000142', usuario_id: 7 }],
        [client, { producto_id: 5, cantidad: 2, referencia: 'venta:B001-000142', usuario_id: 7 }],
      ]);
    });

    test('pide la alerta de stock mínimo solo después de guardar', async () => {
      await service.crear(boleta, vendedor);
      expect(inventarioService.avisarStockBajo).toHaveBeenCalledWith([
        { producto_id: 3, cantidad: 1 },
        { producto_id: 5, cantidad: 2 },
      ]);

      jest.clearAllMocks();
      inventarioService.registrarSalida.mockRejectedValue(
        Object.assign(new Error('Stock insuficiente para Mouse'), { status: 409 })
      );
      await expect(service.crear(boleta, vendedor)).rejects.toMatchObject({ status: 409 });
      expect(inventarioService.avisarStockBajo).not.toHaveBeenCalled();
    });

    test('con tarjeta guarda solo los últimos 4 dígitos de la referencia', async () => {
      await service.crear(
        { ...boleta, metodo_pago: 'tarjeta', referencia_pago: '4111111111111234' },
        vendedor
      );
      expect(pagosRepository.insertar).toHaveBeenCalledWith(
        client,
        expect.objectContaining({ metodo: 'tarjeta', referencia: '1234' })
      );
    });

    test('un pago rechazado no abre la transacción ni guarda nada', async () => {
      await expect(
        service.crear(
          { ...boleta, metodo_pago: 'tarjeta', referencia_pago: '4000000000000002' },
          vendedor
        )
      ).rejects.toMatchObject({ status: 409, message: 'Pago rechazado' });
      expect(inventarioRepository.enTransaccion).not.toHaveBeenCalled();
      expect(repository.insertar).not.toHaveBeenCalled();
    });

    test('el cliente debe existir', async () => {
      clientesRepository.obtenerPorId.mockResolvedValue(undefined);
      await expect(service.crear({ ...boleta, cliente_id: 99 }, vendedor)).rejects.toMatchObject({
        status: 404,
        message: 'Cliente no encontrado',
      });
      expect(inventarioRepository.enTransaccion).not.toHaveBeenCalled();
    });

    test('la factura exige un cliente con RUC', async () => {
      const factura = { ...boleta, tipo_comprobante: 'factura', cliente_id: 2 };

      clientesRepository.obtenerPorId.mockResolvedValue({ id: 2, tipo_documento: 'DNI' });
      await expect(service.crear(factura, vendedor)).rejects.toMatchObject({ status: 400 });
      await expect(service.crear({ ...factura, cliente_id: null }, vendedor)).rejects.toMatchObject({
        status: 400,
      });
      expect(inventarioRepository.enTransaccion).not.toHaveBeenCalled();

      clientesRepository.obtenerPorId.mockResolvedValue({ id: 2, tipo_documento: 'RUC' });
      await service.crear(factura, vendedor);
      expect(repository.siguienteNumero).toHaveBeenCalledWith(client, 'factura');
    });

    test('una boleta puede ir sin cliente o con un cliente con DNI', async () => {
      clientesRepository.obtenerPorId.mockResolvedValue({ id: 3, tipo_documento: 'DNI' });
      await service.crear({ ...boleta, cliente_id: 3 }, vendedor);
      expect(repository.insertar).toHaveBeenCalledWith(
        client,
        expect.objectContaining({ cliente_id: 3 })
      );
    });

    test('un producto inexistente responde 404 y no guarda la venta', async () => {
      productosRepository.bloquearPorIds.mockResolvedValue([productos[0]]);
      await expect(service.crear(boleta, vendedor)).rejects.toMatchObject({
        status: 404,
        message: 'Producto 5 no encontrado',
      });
      expect(repository.insertar).not.toHaveBeenCalled();
    });

    test('un producto desactivado responde 409 con su nombre', async () => {
      productosRepository.bloquearPorIds.mockResolvedValue([
        productos[0],
        { ...productos[1], activo: false },
      ]);
      await expect(service.crear(boleta, vendedor)).rejects.toMatchObject({
        status: 409,
        message: 'El producto Teclado está desactivado',
      });
      expect(repository.insertar).not.toHaveBeenCalled();
    });

    test('un total que no cabe en la base responde 400', async () => {
      productosRepository.bloquearPorIds.mockResolvedValue([
        { ...productos[0], precio_venta: 99999999.99 },
        productos[1],
      ]);
      await expect(service.crear(boleta, vendedor)).rejects.toMatchObject({ status: 400 });
      expect(repository.insertar).not.toHaveBeenCalled();
    });

    test('si falta stock el error de inventario se propaga (la transacción se deshace)', async () => {
      inventarioService.registrarSalida.mockRejectedValue(
        Object.assign(new Error('Stock insuficiente para Mouse'), { status: 409 })
      );
      await expect(service.crear(boleta, vendedor)).rejects.toMatchObject({
        status: 409,
        message: 'Stock insuficiente para Mouse',
      });
      expect(repository.obtenerDetalle).not.toHaveBeenCalled();
    });
  });
});

describe('ventas.service.anular', () => {
  const admin = { id: 1, rol: 'admin' };

  beforeEach(() => {
    jest.resetAllMocks();
    inventarioRepository.enTransaccion.mockImplementation((operacion) => operacion(client));
    repository.bloquearPorId.mockResolvedValue({ id: 50, serie_numero: 'B001-000142', estado: 'pagada' });
    repository.lineasParaDevolver.mockResolvedValue([
      { producto_id: 3, cantidad: 1 },
      { producto_id: 5, cantidad: 2 },
    ]);
    repository.obtenerDetalle.mockResolvedValue({ id: 50, estado: 'anulada' });
  });

  test('devuelve el stock de cada línea, anula la venta y su pago en una transacción', async () => {
    const venta = await service.anular(50, 'El cliente devolvió el producto', admin);

    expect(venta).toEqual({ id: 50, estado: 'anulada' });
    expect(repository.bloquearPorId).toHaveBeenCalledWith(client, 50);
    expect(inventarioService.registrarDevolucion.mock.calls).toEqual([
      [client, { producto_id: 3, cantidad: 1, referencia: 'venta:B001-000142', usuario_id: 1 }],
      [client, { producto_id: 5, cantidad: 2, referencia: 'venta:B001-000142', usuario_id: 1 }],
    ]);
    expect(repository.marcarAnulada).toHaveBeenCalledWith(client, 50, {
      motivo: 'El cliente devolvió el producto',
      usuario_id: 1,
    });
    expect(pagosRepository.anularPorVenta).toHaveBeenCalledWith(client, 50);
  });

  test('el motivo es opcional y se guarda como null', async () => {
    await service.anular(50, undefined, admin);
    expect(repository.marcarAnulada).toHaveBeenCalledWith(client, 50, { motivo: null, usuario_id: 1 });
  });

  test('una venta sin serie usa su id como referencia del kardex', async () => {
    repository.bloquearPorId.mockResolvedValue({ id: 50, serie_numero: null, estado: 'pagada' });
    await service.anular(50, null, admin);
    expect(inventarioService.registrarDevolucion.mock.calls[0][1].referencia).toBe('venta:50');
  });

  test('una venta inexistente responde 404 y no toca el stock', async () => {
    repository.bloquearPorId.mockResolvedValue(undefined);
    await expect(service.anular(99, null, admin)).rejects.toMatchObject({
      status: 404,
      message: 'Venta no encontrada',
    });
    expect(inventarioService.registrarDevolucion).not.toHaveBeenCalled();
    expect(repository.marcarAnulada).not.toHaveBeenCalled();
  });

  test('una venta ya anulada responde 409 y no devuelve el stock otra vez', async () => {
    repository.bloquearPorId.mockResolvedValue({ id: 50, serie_numero: 'B001-000142', estado: 'anulada' });
    await expect(service.anular(50, null, admin)).rejects.toMatchObject({
      status: 409,
      message: 'La venta ya está anulada',
    });
    expect(inventarioService.registrarDevolucion).not.toHaveBeenCalled();
    expect(pagosRepository.anularPorVenta).not.toHaveBeenCalled();
  });

  test('si falla una devolución se propaga el error y la venta no queda anulada', async () => {
    inventarioService.registrarDevolucion.mockRejectedValue(
      Object.assign(new Error('Producto no encontrado'), { status: 404 })
    );
    await expect(service.anular(50, null, admin)).rejects.toMatchObject({ status: 404 });
    expect(repository.marcarAnulada).not.toHaveBeenCalled();
    expect(repository.obtenerDetalle).not.toHaveBeenCalled();
  });
});
