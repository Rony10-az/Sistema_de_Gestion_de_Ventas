import { apiFetch } from '../lib/fetcher';
import { USAR_MOCKS } from '../lib/mock';

export function listarReservas({ buscar = '', pagina = 1 } = {}) {
  const limite = 10;
  if (USAR_MOCKS) return Promise.resolve({ data: [], total: 0, pagina, limite });
  const consulta = new URLSearchParams({ buscar, pagina, limite });
  return apiFetch(`/reservas?${consulta}`);
}

// Cierra una reserva pendiente: 'atendida' o 'cancelada'. No mueve el stock.
export function cambiarEstadoReserva(id, estado) {
  if (USAR_MOCKS) return Promise.resolve({ id, estado });
  return apiFetch(`/reservas/${id}/estado`, { method: 'PATCH', body: { estado } });
}
