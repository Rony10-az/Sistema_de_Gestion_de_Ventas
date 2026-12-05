-- Catálogo de ejemplo de la tienda: 6 categorías y 20 productos con foto, marca, precio,
-- stock y descripción (los mismos de frontend/src/mocks/tienda.mock.js).
--
-- NO se aplica solo: no está en seeds/ ni en migrations/. Se carga a mano, una vez
-- (ver docs/ARQUITECTURA_Y_DESPLIEGUE.md). Se puede repetir sin duplicar ni pisar nada.
--
-- Datos inventados, solo para demostración:
--   * precio_compra = 65 % del precio de venta (el mock no tiene costo).
--   * El stock entra directo, sin compra: no queda en el kardex.
--   * Fotos de Unsplash (imagen_url guarda la dirección; el frontend pide el tamaño).
--   * Lo que la tabla no guarda (etiqueta, precio anterior, calificación, reseñas) no se carga;
--     la ficha técnica se agrega al final de la descripción.

INSERT INTO categorias (nombre)
SELECT v.nombre
FROM (VALUES
  ('Cargadores y cables'),
  ('Audio'),
  ('Periféricos'),
  ('Almacenamiento y memoria'),
  ('Repuestos'),
  ('Herramientas')
) AS v(nombre)
WHERE NOT EXISTS (SELECT 1 FROM categorias c WHERE LOWER(c.nombre) = LOWER(v.nombre));

INSERT INTO productos
  (sku, nombre, descripcion, categoria_id, precio_compra, precio_venta, stock, stock_minimo, marca, imagen_url)
SELECT v.sku, v.nombre, v.descripcion, c.id, v.compra, v.venta, v.stock, v.minimo, v.marca, v.imagen
FROM (VALUES
  ('TFX-101', 'Cable USB-C a USB-C trenzado 2 m', 'Cable con malla de nailon y conectores reforzados. Sirve para celulares, tablets y laptops que cargan por USB-C. Ficha técnica: Longitud: 2 m · Potencia: Hasta 100 W · Datos: 480 Mbps · Material: Nailon trenzado.', 'Cargadores y cables', 25.94, 39.90, 48, 5, 'Baseus', 'https://images.unsplash.com/photo-1760377821967-8bb2f250e041'),
  ('TFX-102', 'Cargador GaN 65 W de 3 puertos', 'Tecnología GaN: más pequeño y frío que un cargador común. Reparte la potencia entre sus tres puertos. Ficha técnica: Potencia: 65 W · Puertos: 2 USB-C + 1 USB-A · Tecnología: GaN II · Enchufe: Plegable.', 'Cargadores y cables', 96.85, 149.00, 22, 5, 'Anker', 'https://images.unsplash.com/photo-1557767382-97b28f5488e7'),
  ('TFX-103', 'Batería externa 20 000 mAh', 'Carga dos equipos a la vez y se recarga por USB-C en unas cuatro horas. Ficha técnica: Capacidad: 20 000 mAh · Salida: 22.5 W · Puertos: 2 USB-A + 1 USB-C · Peso: 370 g.', 'Cargadores y cables', 77.35, 119.00, 15, 5, 'Xiaomi', 'https://images.unsplash.com/photo-1566554738544-d962991c3fee'),
  ('TFX-104', 'Cable HDMI 2.1 8K de 2 m', 'Cable certificado para HDMI 2.1, con conectores bañados en oro. Ficha técnica: Versión: HDMI 2.1 · Resolución: 8K 60 Hz · 4K 120 Hz · Longitud: 2 m · Ancho de banda: 48 Gbps.', 'Cargadores y cables', 29.84, 45.90, 30, 5, 'Ugreen', 'https://images.unsplash.com/photo-1583259034006-5ea8361109e7'),
  ('TFX-105', 'Audífonos Bluetooth con cancelación de ruido', 'Cancelación activa de ruido con modo ambiente. Se conectan a dos equipos a la vez. Ficha técnica: Batería: Hasta 40 h · Conexión: Bluetooth 5.3 · Cancelación: Activa (ANC) · Carga: USB-C.', 'Audio', 187.85, 289.00, 9, 5, 'Soundcore', 'https://images.unsplash.com/photo-1585298723682-7115561c51b7'),
  ('TFX-106', 'Audífonos inalámbricos TWS', 'Audífonos sin cables con control táctil y resistencia al sudor. Ficha técnica: Batería: 6 h + 24 h en estuche · Conexión: Bluetooth 5.3 · Resistencia: IPX4 · Carga: USB-C.', 'Audio', 64.94, 99.90, 26, 5, 'Xiaomi', 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df'),
  ('TFX-107', 'Mouse inalámbrico silencioso', 'Receptor USB de bolsillo y diseño para ambas manos. Ficha técnica: Conexión: Receptor USB 2.4 GHz · Sensor: 1000 DPI · Batería: 1 pila AA, 18 meses · Clic: Silencioso.', 'Periféricos', 45.44, 69.90, 34, 5, 'Logitech', 'https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7'),
  ('TFX-108', 'Mouse gamer ultraligero 26 000 DPI', 'Carcasa con panal para bajar el peso y cable flexible tipo paracord. Ficha técnica: Peso: 59 g · Sensor: 26 000 DPI · Botones: 6 programables · Cable: Paracord 1.8 m.', 'Periféricos', 103.35, 159.00, 11, 5, 'HyperX', 'https://images.unsplash.com/photo-1771444700533-ff7aa34d29fe'),
  ('TFX-109', 'Teclado mecánico RGB switches rojos', 'Formato compacto sin teclado numérico, iluminación RGB por tecla y switches intercambiables. Ficha técnica: Switches: Rojos lineales · Formato: TKL (87 teclas) · Iluminación: RGB por tecla · Cable: USB-C desmontable.', 'Periféricos', 142.35, 219.00, 7, 5, 'Redragon', 'https://images.unsplash.com/photo-1547394765-185e1e68f34e'),
  ('TFX-110', 'Cámara web Full HD 1080p', 'Micrófono estéreo, enfoque automático y tapa de privacidad. Ficha técnica: Resolución: 1080p a 30 fps · Micrófono: Estéreo · Enfoque: Automático · Montaje: Clip para monitor.', 'Periféricos', 129.35, 199.00, 6, 5, 'Logitech', 'https://images.unsplash.com/photo-1760348213920-d2a90ed705fd'),
  ('TFX-111', 'Adaptador Wi-Fi USB doble banda', 'Dos antenas de alta ganancia y conexión a 2.4 y 5 GHz. Ficha técnica: Velocidad: Hasta 1300 Mbps · Bandas: 2.4 GHz y 5 GHz · Antenas: 2 externas · Puerto: USB 3.0.', 'Periféricos', 45.44, 69.90, 18, 5, 'TP-Link', 'https://images.unsplash.com/photo-1785175861969-b4518b2eaaa6'),
  ('TFX-112', 'Hub USB 3.0 de 7 puertos con interruptores', 'Enciende y apaga cada puerto por separado. Incluye entrada de energía adicional. Ficha técnica: Puertos: 7 USB 3.0 · Velocidad: 5 Gbps · Interruptores: Uno por puerto · Cable: 1 m.', 'Periféricos', 51.94, 79.90, 13, 5, 'Ugreen', 'https://images.unsplash.com/photo-1760376789487-994070337c76'),
  ('TFX-113', 'SSD NVMe M.2 de 1 TB', 'Unidad PCIe 4.0 para laptops y PCs con ranura M.2. La instalamos gratis si la compras en tienda. Ficha técnica: Capacidad: 1 TB · Interfaz: PCIe 4.0 NVMe · Lectura: 6000 MB/s · Formato: M.2 2280.', 'Almacenamiento y memoria', 168.35, 259.00, 10, 5, 'Kingston', 'https://images.unsplash.com/photo-1669480380758-4b163a33f6f9'),
  ('TFX-114', 'SSD portátil USB-C de 1 TB', 'Disco externo con carcasa de goma y gancho para colgar. Ficha técnica: Capacidad: 1 TB · Velocidad: 1050 MB/s · Conexión: USB-C 3.2 · Resistencia: IP65, caídas de 2 m.', 'Almacenamiento y memoria', 226.85, 349.00, 4, 5, 'SanDisk', 'https://images.unsplash.com/photo-1779896412305-638de9b07d8a'),
  ('TFX-115', 'Memoria RAM DDR4 16 GB 3200 MHz', 'Módulo SODIMM para laptop. Te ayudamos a ver si tu equipo es compatible antes de comprar. Ficha técnica: Capacidad: 16 GB · Tipo: DDR4 SODIMM · Frecuencia: 3200 MHz · Voltaje: 1.2 V.', 'Almacenamiento y memoria', 122.85, 189.00, 3, 5, 'Kingston Fury', 'https://images.unsplash.com/photo-1541029071515-84cc54f84dc5'),
  ('TFX-116', 'Pantalla de repuesto OLED para celular', 'Indica el modelo exacto de tu celular y confirmamos el stock antes de que vengas. Ficha técnica: Tipo: OLED con táctil · Incluye: Marco y adhesivo · Garantía: 3 meses · Instalación: En tienda.', 'Repuestos', 161.85, 249.00, 5, 5, 'Genérica premium', 'https://images.unsplash.com/photo-1639776738932-956082f0b704'),
  ('TFX-117', 'Batería interna para laptop 45 Wh', 'Celdas nuevas con protección contra sobrecarga. Confirmamos la compatibilidad con tu modelo. Ficha técnica: Capacidad: 45 Wh · Celdas: 3 de litio · Garantía: 6 meses · Instalación: En tienda.', 'Repuestos', 116.35, 179.00, 2, 5, 'Genérica premium', 'https://images.unsplash.com/photo-1769085794153-54fd3d57efaf'),
  ('TFX-118', 'Reloj inteligente deportivo', 'Pantalla AMOLED, GPS integrado y hasta 12 días de batería. Ficha técnica: Pantalla: AMOLED 1.43" · GPS: Integrado · Batería: Hasta 12 días · Resistencia: 5 ATM.', 'Audio', 213.85, 329.00, 0, 5, 'Amazfit', 'https://images.unsplash.com/photo-1546868871-7041f2a55e12'),
  ('TFX-119', 'Kit de destornilladores de precisión 64 en 1', 'Puntas de acero S2 magnetizadas, mango giratorio y estuche con cada punta rotulada. Ficha técnica: Puntas: 64 de acero S2 · Mango: Aluminio con giro · Extras: Pinza, ventosa y palanca · Estuche: Rotulado.', 'Herramientas', 58.44, 89.90, 20, 5, 'TecniFix', 'https://images.unsplash.com/photo-1524224313114-ebd9c49dde82'),
  ('TFX-120', 'Kit de mantenimiento: pasta térmica y limpieza', 'Pasta térmica, alcohol isopropílico, brochas antiestáticas y una guía paso a paso. Ficha técnica: Pasta térmica: 4 g, 12.8 W/mK · Limpieza: Alcohol isopropílico 99 % · Brochas: 2 antiestáticas · Guía: Paso a paso impresa.', 'Herramientas', 32.44, 49.90, 25, 5, 'TecniFix', 'https://images.unsplash.com/photo-1597138804456-e7dca7f59d54')
) AS v(sku, nombre, descripcion, categoria, compra, venta, stock, minimo, marca, imagen)
JOIN categorias c ON LOWER(c.nombre) = LOWER(v.categoria)
ON CONFLICT DO NOTHING;
