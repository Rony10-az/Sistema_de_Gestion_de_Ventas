-- Cinco productos con marca y código de fabricante para probar fichas y fotos en
-- Open Icecat (los mismos del piloto de frontend). Precios y stock son de prueba.

INSERT INTO productos
  (sku, nombre, categoria_id, precio_compra, precio_venta, stock, stock_minimo, marca, codigo_fabricante)
SELECT v.sku, v.nombre, c.id, v.compra, v.venta, v.stock, v.minimo, v.marca, v.codigo
FROM (VALUES
  ('ICE-001', 'Teclado Logitech K120', 28.00, 45.90, 20, 5, 'Logitech', '920-002479'),
  ('ICE-002', 'Mouse inalámbrico Logitech M185', 32.00, 54.90, 30, 8, 'Logitech', '910-002238'),
  ('ICE-003', 'Monitor Dell P2422H', 560.00, 749.00, 8, 2, 'Dell', '210-AZYX'),
  ('ICE-004', 'SSD Kingston A400 480 GB', 95.00, 149.00, 25, 5, 'Kingston', 'SA400S37/480G'),
  ('ICE-005', 'SSD Samsung 970 EVO Plus 500 GB', 180.00, 259.00, 15, 4, 'Samsung', 'MZ-V7S500BW')
) AS v(sku, nombre, compra, venta, stock, minimo, marca, codigo)
JOIN categorias c ON LOWER(c.nombre) = 'general'
ON CONFLICT DO NOTHING;
