const catalogo = [
  ['SSD-500', 'SSD SATA 500 GB', 1, 90, 139.9, 12, 4],
  ['SSD-1TB', 'SSD NVMe 1 TB', 1, 180, 259.9, 4, 4],
  ['USB-64', 'Memoria USB 64 GB', 1, 14, 29.9, 18, 5],
  ['HDMI-2M', 'Cable HDMI 2 m', 2, 9, 19.9, 24, 6],
  ['USB-C-1M', 'Cable USB-C 1 m', 2, 8, 17.9, 0, 5],
  ['HUB-4', 'Adaptador USB de 4 puertos', 2, 20, 39.9, 9, 3],
  ['RAM-8', 'Memoria RAM DDR4 8 GB', 3, 65, 99.9, 6, 4],
  ['RAM-16', 'Memoria RAM DDR4 16 GB', 3, 108, 159.9, 2, 3],
  ['PSU-550', 'Fuente de poder 550 W', 3, 116, 179.9, 3, 2],
  ['TEC-001', 'Teclado mecánico', 4, 120, 189.9, 23, 5],
  ['MOU-001', 'Mouse inalámbrico', 4, 35, 59.9, 2, 4],
  ['AUD-001', 'Audífonos con micrófono', 4, 25, 49.9, 7, 3],
  ['NET-C6', 'Cable de red Cat 6', 5, 5, 12.9, 20, 8],
  ['NET-W5', 'Adaptador Wi-Fi USB', 5, 33, 54.9, 3, 2],
  ['VGA-2M', 'Cable VGA 2 m', 2, 7, 15.9, 0, 2, false],
];

export const productosMock = catalogo.map(
  ([sku, nombre, categoria_id, precio_compra, precio_venta, stock, stock_minimo, activo = true], indice) => ({
    id: indice + 1, sku, nombre, categoria_id, precio_compra, precio_venta, stock, stock_minimo, activo,
  }),
);

export const movimientosMock = [
  { id: 4, producto_id: 10, tipo: 'salida', cantidad: -2, stock_resultante: 23, referencia: 'venta:B001-000142',
    motivo: null, usuario_id: 2, usuario_nombre: 'Luis Huamán', fecha: '2026-11-27T15:40:00Z' },
  { id: 3, producto_id: 11, tipo: 'entrada', cantidad: 2, stock_resultante: 2, referencia: 'compra:2',
    motivo: null, usuario_id: 3, usuario_nombre: 'Carla Rojas', fecha: '2026-11-26T22:40:00Z' },
  { id: 2, producto_id: 10, tipo: 'ajuste', cantidad: 5, stock_resultante: 25, referencia: null,
    motivo: 'Conteo físico de almacén', usuario_id: 1, usuario_nombre: 'Rosa Quispe', fecha: '2026-11-26T16:00:00Z' },
  { id: 1, producto_id: 10, tipo: 'entrada', cantidad: 20, stock_resultante: 20, referencia: 'compra:1',
    motivo: null, usuario_id: 1, usuario_nombre: 'Rosa Quispe', fecha: '2026-11-25T15:30:00Z' },
];
