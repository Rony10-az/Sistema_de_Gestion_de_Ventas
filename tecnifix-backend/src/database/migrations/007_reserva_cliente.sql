-- Al atender una reserva, quien reservó queda registrado como cliente.
-- La columna es opcional: las reservas pendientes o canceladas no tienen cliente,
-- y si se borra el cliente la reserva se conserva.

ALTER TABLE reservas
    ADD COLUMN IF NOT EXISTS cliente_id INTEGER REFERENCES clientes(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS reservas_por_cliente ON reservas (cliente_id);
