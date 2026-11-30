-- Reservas de la tienda pública: el cliente aparta un pedido para pagarlo y
-- recogerlo en tienda. La reserva NO descuenta stock: eso lo hace la venta.

CREATE TABLE IF NOT EXISTS reservas (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(150) NOT NULL,
    documento VARCHAR(11) NOT NULL,
    telefono VARCHAR(9) NOT NULL,
    estado VARCHAR(10) NOT NULL DEFAULT 'pendiente'
        CHECK (estado IN ('pendiente', 'atendida', 'cancelada')),
    fecha TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS reservas_por_fecha ON reservas (fecha DESC, id DESC);

CREATE TABLE IF NOT EXISTS reserva_detalle (
    id SERIAL PRIMARY KEY,
    reserva_id INTEGER NOT NULL REFERENCES reservas(id) ON DELETE CASCADE,
    producto_id INTEGER NOT NULL REFERENCES productos(id),
    cantidad INTEGER NOT NULL CHECK (cantidad > 0),
    UNIQUE (reserva_id, producto_id)
);
