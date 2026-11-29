// Llamadas al dominio /reportes del backend (o a los datos de prueba si USAR_MOCKS).
// Rutas: GET /reportes/resumen?desde=&hasta= · GET /reportes/productos-mas-vendidos?desde=&hasta=&limite=
// Las fechas son días de Lima (AAAA-MM-DD). Solo cuentan las ventas pagadas.

import { apiFetch } from '../lib/fetcher';
import { USAR_MOCKS, simular } from '../lib/mock';
import { masVendidosMock, resumenMock } from '../mocks/reportes.mock';

export { hoyLima } from './fechas-lima';

function consulta(filtros) {
  const params = new URLSearchParams();
  Object.entries(filtros).forEach(([clave, valor]) => {
    if (valor) params.set(clave, valor);
  });
  const texto = params.toString();
  return texto ? `?${texto}` : '';
}

// { desde, hasta, total_vendido, numero_ventas, ticket_promedio, ventas_por_dia, ventas_por_vendedor }
// Para "vendido hoy": desde y hasta iguales a hoyLima().
export function obtenerResumen({ desde = '', hasta = '' } = {}) {
  if (USAR_MOCKS) {
    try {
      return simular(resumenMock({ desde, hasta }));
    } catch (error) {
      return Promise.reject(error);
    }
  }
  return apiFetch(`/reportes/resumen${consulta({ desde, hasta })}`);
}

// Arreglo simple (sin { data }): [{ producto_id, sku, nombre, unidades, subtotal }]
export function productosMasVendidos({ desde = '', hasta = '', limite = 5 } = {}) {
  if (USAR_MOCKS) {
    try {
      return simular(masVendidosMock({ desde, hasta, limite }));
    } catch (error) {
      return Promise.reject(error);
    }
  }
  return apiFetch(`/reportes/productos-mas-vendidos${consulta({ desde, hasta, limite })}`);
}
