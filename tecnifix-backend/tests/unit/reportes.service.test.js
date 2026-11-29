jest.mock('../../src/repositories/reportes.repository');
const repository = require('../../src/repositories/reportes.repository');
const service = require('../../src/services/reportes.service');

// 9 de marzo de 2026 a las 22:00 en Lima, que en UTC ya es el 10 de marzo a las 03:00.
const AHORA = new Date('2026-03-10T03:00:00Z');
const admin = { id: 1, rol: 'admin' };
const vendedor = { id: 7, rol: 'vendedor' };

describe('reportes.service', () => {
  describe('hoyEnLima', () => {
    test('usa el día de Lima aunque en UTC ya sea el siguiente', () => {
      expect(service.hoyEnLima(AHORA)).toBe('2026-03-09');
      expect(service.hoyEnLima(new Date('2026-03-10T05:00:00Z'))).toBe('2026-03-10');
    });
  });

  describe('resolverRango', () => {
    const resolver = (datos) => service.resolverRango({ desde: '', hasta: '', ...datos }, AHORA);

    test('sin fechas son los últimos 30 días hasta hoy', () => {
      expect(resolver({})).toEqual({ desde: '2026-02-08', hasta: '2026-03-09' });
    });

    test('con solo desde llega hasta hoy', () => {
      expect(resolver({ desde: '2026-03-01' })).toEqual({ desde: '2026-03-01', hasta: '2026-03-09' });
    });

    test('con solo hasta son los 30 días que terminan ese día', () => {
      expect(resolver({ hasta: '2026-03-31' })).toEqual({ desde: '2026-03-02', hasta: '2026-03-31' });
    });

    test('con ambas respeta el rango, incluido un solo día', () => {
      expect(resolver({ desde: '2026-01-01', hasta: '2026-01-31' })).toEqual({
        desde: '2026-01-01',
        hasta: '2026-01-31',
      });
      expect(resolver({ desde: '2026-03-05', hasta: '2026-03-05' })).toEqual({
        desde: '2026-03-05',
        hasta: '2026-03-05',
      });
    });

    test('desde posterior a hasta responde 400', () => {
      expect(() => resolver({ desde: '2026-03-10', hasta: '2026-03-09' })).toThrow(
        expect.objectContaining({ status: 400 })
      );
      // Solo desde, pero en el futuro: también queda después de hoy.
      expect(() => resolver({ desde: '2026-12-01' })).toThrow(expect.objectContaining({ status: 400 }));
    });

    test('un rango de más de 366 días responde 400', () => {
      expect(resolver({ desde: '2025-03-09', hasta: '2026-03-09' })).toEqual({
        desde: '2025-03-09',
        hasta: '2026-03-09',
      }); // 366 días contando ambos extremos
      expect(() => resolver({ desde: '2025-03-08', hasta: '2026-03-09' })).toThrow(
        expect.objectContaining({ status: 400, message: 'El rango no puede pasar de 366 días' })
      );
    });
  });

  describe('resumen', () => {
    const porDia = [
      { periodo: '2026-03-07', cantidad: 2, total: 236.1 },
      { periodo: '2026-03-08', cantidad: 0, total: 0 },
      { periodo: '2026-03-09', cantidad: 1, total: 59.2 },
    ];
    const porVendedor = [{ vendedor_id: 1, vendedor_nombre: 'Rosa', cantidad: 3, total: 295.3 }];

    beforeEach(() => {
      jest.resetAllMocks();
      repository.ventasPorDia.mockResolvedValue(porDia);
      repository.ventasPorVendedor.mockResolvedValue(porVendedor);
    });

    test('suma los días, calcula el ticket promedio y devuelve el rango usado', async () => {
      const resultado = await service.resumen({ desde: '2026-03-07', hasta: '' }, admin, AHORA);

      expect(resultado).toEqual({
        desde: '2026-03-07',
        hasta: '2026-03-09',
        total_vendido: 295.3,
        numero_ventas: 3,
        ticket_promedio: 98.43,
        ventas_por_dia: porDia,
        ventas_por_vendedor: porVendedor,
      });
    });

    test('suma en céntimos, sin errores de decimales', async () => {
      repository.ventasPorDia.mockResolvedValue([
        { periodo: '2026-03-08', cantidad: 1, total: 0.1 },
        { periodo: '2026-03-09', cantidad: 1, total: 0.2 },
      ]);
      const { total_vendido, ticket_promedio } = await service.resumen({ desde: '', hasta: '' }, admin, AHORA);
      expect(total_vendido).toBe(0.3);
      expect(ticket_promedio).toBe(0.15);
    });

    test('sin ventas el total y el ticket promedio son 0', async () => {
      repository.ventasPorDia.mockResolvedValue([{ periodo: '2026-03-09', cantidad: 0, total: 0 }]);
      repository.ventasPorVendedor.mockResolvedValue([]);
      const resultado = await service.resumen({ desde: '', hasta: '' }, admin, AHORA);
      expect(resultado).toMatchObject({ total_vendido: 0, numero_ventas: 0, ticket_promedio: 0 });
      expect(resultado.ventas_por_vendedor).toEqual([]);
    });

    test('el admin consulta las ventas de todos y el vendedor solo las suyas', async () => {
      await service.resumen({ desde: '', hasta: '' }, admin, AHORA);
      await service.resumen({ desde: '', hasta: '' }, vendedor, AHORA);

      const alcance = (mock) => mock.mock.calls.map(([filtros]) => filtros.vendedorId);
      expect(alcance(repository.ventasPorDia)).toEqual([null, 7]);
      expect(alcance(repository.ventasPorVendedor)).toEqual([null, 7]);
    });

    test('un rango inválido no consulta la base', async () => {
      await expect(
        service.resumen({ desde: '2026-03-10', hasta: '2026-03-01' }, admin, AHORA)
      ).rejects.toMatchObject({ status: 400 });
      expect(repository.ventasPorDia).not.toHaveBeenCalled();
    });
  });

  describe('productosMasVendidos', () => {
    beforeEach(() => {
      jest.resetAllMocks();
      repository.productosMasVendidos.mockResolvedValue([{ producto_id: 3 }]);
    });

    test('pasa el rango resuelto y el límite, y devuelve la lista tal cual', async () => {
      const lista = await service.productosMasVendidos({ desde: '', hasta: '2026-03-31', limite: 5 }, AHORA);
      expect(lista).toEqual([{ producto_id: 3 }]);
      expect(repository.productosMasVendidos).toHaveBeenCalledWith({
        desde: '2026-03-02',
        hasta: '2026-03-31',
        limite: 5,
      });
    });

    test('un rango inválido responde 400', async () => {
      await expect(
        service.productosMasVendidos({ desde: '2026-03-10', hasta: '2026-03-01', limite: 5 }, AHORA)
      ).rejects.toMatchObject({ status: 400 });
      expect(repository.productosMasVendidos).not.toHaveBeenCalled();
    });
  });
});
