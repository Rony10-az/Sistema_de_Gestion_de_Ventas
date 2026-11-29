-- La fecha de las ventas pasa a llevar zona horaria, como la de compras y la del kardex.
-- En 001_init.sql era TIMESTAMP (sin zona) y 002 solo le cambió el nombre: la API la
-- interpretaba con la zona del servidor y el filtro por día de Lima daba resultados
-- distintos según dónde corriera la base.
--
-- Los valores que ya existían se leen en la zona horaria de la base, la misma con la que
-- NOW() los había guardado. El índice ventas_por_fecha se reconstruye solo.
ALTER TABLE ventas ALTER COLUMN fecha TYPE TIMESTAMPTZ;
