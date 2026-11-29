// Ayudas de fechas en hora de Lima (UTC-5, sin horario de verano).
// La API manda las fechas en UTC y recibe los rangos como días de Lima (AAAA-MM-DD).

const formatoDia = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Lima', year: 'numeric', month: '2-digit', day: '2-digit',
});

// "2026-11-28T03:30:00.000Z" → "2026-11-27" (el día en Lima)
export function diaLima(valor = new Date()) {
  return formatoDia.format(new Date(valor));
}

// Hoy en Lima como AAAA-MM-DD. "Vendido hoy" = resumen con desde = hasta = hoyLima().
export function hoyLima() {
  return diaLima();
}

// Suma (o resta, con un número negativo) días a un día AAAA-MM-DD.
export function sumarDias(dia, dias) {
  const fecha = new Date(`${dia}T12:00:00Z`);
  fecha.setUTCDate(fecha.getUTCDate() + dias);
  return fecha.toISOString().slice(0, 10);
}

// Cuántos días hay de `desde` a `hasta` (0 si es el mismo día).
export function diasEntre(desde, hasta) {
  return Math.round((Date.parse(`${hasta}T00:00:00Z`) - Date.parse(`${desde}T00:00:00Z`)) / 86400000);
}

// Primer día del mes de un día AAAA-MM-DD.
export function inicioDeMes(dia) {
  return `${dia.slice(0, 7)}-01`;
}

// Un día y una hora de Lima ("2026-11-29", "08:05") → ISO en UTC.
export function isoLima(dia, hora) {
  return new Date(`${dia}T${hora}:00-05:00`).toISOString();
}

// ¿Es un día AAAA-MM-DD que existe en el calendario?
export function esDiaValido(texto) {
  return /^\d{4}-\d{2}-\d{2}$/.test(texto) && new Date(`${texto}T00:00:00Z`).toISOString().slice(0, 10) === texto;
}

const formatoFechaLima = new Intl.DateTimeFormat('es-PE', {
  timeZone: 'America/Lima', day: '2-digit', month: '2-digit', year: 'numeric',
});
const formatoFechaHoraLima = new Intl.DateTimeFormat('es-PE', {
  timeZone: 'America/Lima', day: '2-digit', month: '2-digit', year: 'numeric',
  hour: '2-digit', minute: '2-digit', hour12: false,
});

// "2026-11-28T03:30:00.000Z" → "27/11/2026" (siempre en hora de Lima, sin importar la zona del navegador)
export function formatearFechaLima(valor) {
  return valor ? formatoFechaLima.format(new Date(valor)) : '';
}

// "2026-11-28T03:30:00.000Z" → "27/11/2026, 22:30"
export function formatearFechaHoraLima(valor) {
  return valor ? formatoFechaHoraLima.format(new Date(valor)) : '';
}
