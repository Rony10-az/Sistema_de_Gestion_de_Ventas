// Reglas de negocio de los reportes: completa y comprueba el rango de fechas, aplica el
// alcance según el rol y calcula los totales. El SQL vive en reportes.repository.js.

const reportesRepository = require('../repositories/reportes.repository');

const ZONA = 'America/Lima';
const DIAS_POR_DEFECTO = 30;
const DIAS_MAXIMOS = 366;
const MS_POR_DIA = 24 * 60 * 60 * 1000;

function errorHttp(status, mensaje) {
  const error = new Error(mensaje);
  error.status = status;
  return error;
}

const aMs = (dia) => Date.parse(`${dia}T00:00:00Z`);

// "AAAA-MM-DD" de hoy en Lima, aunque el servidor corra en otra zona horaria.
function hoyEnLima(ahora = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: ZONA,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(ahora);
}

function sumarDias(dia, dias) {
  return new Date(aMs(dia) + dias * MS_POR_DIA).toISOString().slice(0, 10);
}

// Sin fechas: los últimos 30 días hasta hoy. Con solo "desde": hasta hoy. Con solo
// "hasta": los 30 días que terminan ese día. '' significa "no enviada".
function resolverRango({ desde, hasta }, ahora = new Date()) {
  const fin = hasta || hoyEnLima(ahora);
  const inicio = desde || sumarDias(fin, -(DIAS_POR_DEFECTO - 1));

  if (aMs(inicio) > aMs(fin)) {
    throw errorHttp(400, 'La fecha inicial no puede ser posterior a la final');
  }
  if ((aMs(fin) - aMs(inicio)) / MS_POR_DIA + 1 > DIAS_MAXIMOS) {
    throw errorHttp(400, `El rango no puede pasar de ${DIAS_MAXIMOS} días`);
  }
  return { desde: inicio, hasta: fin };
}

// Se suma en céntimos para no arrastrar errores de decimales.
const centimos = (monto) => Math.round(monto * 100);

// El admin ve las ventas de todos; el vendedor, solo las suyas.
async function resumen({ desde, hasta }, usuario, ahora = new Date()) {
  const rango = resolverRango({ desde, hasta }, ahora);
  const filtros = { ...rango, vendedorId: usuario.rol === 'vendedor' ? usuario.id : null };

  const [ventasPorDia, ventasPorVendedor] = await Promise.all([
    reportesRepository.ventasPorDia(filtros),
    reportesRepository.ventasPorVendedor(filtros),
  ]);

  const numeroVentas = ventasPorDia.reduce((suma, dia) => suma + dia.cantidad, 0);
  const totalCentimos = ventasPorDia.reduce((suma, dia) => suma + centimos(dia.total), 0);

  return {
    ...rango,
    total_vendido: totalCentimos / 100,
    numero_ventas: numeroVentas,
    ticket_promedio: numeroVentas ? Math.round(totalCentimos / numeroVentas) / 100 : 0,
    ventas_por_dia: ventasPorDia,
    ventas_por_vendedor: ventasPorVendedor,
  };
}

async function productosMasVendidos({ desde, hasta, limite }, ahora = new Date()) {
  const rango = resolverRango({ desde, hasta }, ahora);
  return reportesRepository.productosMasVendidos({ ...rango, limite });
}

module.exports = { resumen, productosMasVendidos, resolverRango, hoyEnLima };
