-- Numeración de comprobantes y anulación de ventas.
-- Usa IF NOT EXISTS para poder repetirse sobre una base local ya modificada a mano.

-- ----------------------------------------------------- series de comprobantes
-- Un correlativo por serie. El módulo de ventas lo avanza dentro de su transacción con
--   UPDATE series_comprobante SET ultimo_numero = ultimo_numero + 1
--   WHERE serie = $1 RETURNING ultimo_numero
-- que bloquea la fila hasta el COMMIT: dos ventas nunca reciben el mismo número y, si
-- una venta falla, su número no se pierde.
CREATE TABLE IF NOT EXISTS series_comprobante (
    serie VARCHAR(4) PRIMARY KEY,
    tipo_comprobante VARCHAR(10) NOT NULL UNIQUE
        CHECK (tipo_comprobante IN ('boleta', 'factura')),
    ultimo_numero INTEGER NOT NULL DEFAULT 0 CHECK (ultimo_numero >= 0)
);

INSERT INTO series_comprobante (serie, tipo_comprobante) VALUES
    ('B001', 'boleta'),
    ('F001', 'factura')
ON CONFLICT DO NOTHING;

-- -------------------------------------------------------------- anulación
ALTER TABLE ventas
    ADD COLUMN IF NOT EXISTS motivo_anulacion VARCHAR(200),
    ADD COLUMN IF NOT EXISTS anulada_por INTEGER REFERENCES usuarios(id),
    ADD COLUMN IF NOT EXISTS anulada_en TIMESTAMPTZ;

-- El pago de una venta anulada pasa a 'anulado'.
ALTER TABLE pagos DROP CONSTRAINT IF EXISTS pagos_estado_valido;
ALTER TABLE pagos ADD CONSTRAINT pagos_estado_valido
    CHECK (estado IN ('aprobado', 'anulado'));

-- ---------------------------------------------------------------- consultas
-- Historial y reportes filtran y ordenan por fecha.
CREATE INDEX IF NOT EXISTS ventas_por_fecha ON ventas (fecha DESC, id DESC);
