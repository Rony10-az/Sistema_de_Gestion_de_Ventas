-- Datos para mostrar el producto en la tienda y buscar su ficha (por ejemplo, en
-- Open Icecat). Todos son opcionales: no cambian nada de lo que ya funciona.

ALTER TABLE productos
    ADD COLUMN IF NOT EXISTS marca VARCHAR(60),
    ADD COLUMN IF NOT EXISTS codigo_fabricante VARCHAR(60),
    ADD COLUMN IF NOT EXISTS gtin VARCHAR(14),
    ADD COLUMN IF NOT EXISTS imagen_url VARCHAR(500);
