'use client';

// Gráfico de barras verticales en SVG puro (no hay librería de gráficos).
// datos: [{ periodo: 'AAAA-MM-DD', cantidad, total }] (el formato de ventas_por_dia del resumen).
// Cada barra tiene un <title> con el detalle al pasar el mouse. Se reutiliza en /reportes.

import { formatearNumero, formatearSoles } from '@/lib/formato';

const ANCHO = 640;
const ALTO = 240;
const MARGEN = { izq: 56, der: 8, arriba: 12, abajo: 28 };

// AAAA-MM-DD → DD/MM/AAAA (sin pasar por Date: ya es un día de Lima)
export function textoDia(dia) {
  return dia ? dia.split('-').reverse().join('/') : '';
}

// Redondea el máximo a un valor "bonito" (1, 2, 5 o 10 × una potencia de 10) para el eje.
function maximoEje(maximo) {
  if (maximo <= 0) return 1;
  const potencia = 10 ** Math.floor(Math.log10(maximo));
  const fraccion = maximo / potencia;
  const bonito = fraccion <= 1 ? 1 : fraccion <= 2 ? 2 : fraccion <= 5 ? 5 : 10;
  return bonito * potencia;
}

export function GraficoBarras({ datos, etiqueta = 'Ventas por día' }) {
  const eje = maximoEje(Math.max(0, ...datos.map((d) => d.total)));
  const anchoUtil = ANCHO - MARGEN.izq - MARGEN.der;
  const altoUtil = ALTO - MARGEN.arriba - MARGEN.abajo;
  const paso = anchoUtil / datos.length;
  const ancho = Math.max(1, paso * 0.7); // con rangos largos (hasta 366 días) las barras son muy finas
  const y = (valor) => MARGEN.arriba + altoUtil - (valor / eje) * altoUtil;

  const total = datos.reduce((suma, d) => suma + d.total, 0);
  const ventas = datos.reduce((suma, d) => suma + d.cantidad, 0);
  const resumen = `${etiqueta}: ${formatearSoles(total)} en ${ventas} ventas, del ${textoDia(datos[0]?.periodo)} al ${textoDia(datos.at(-1)?.periodo)}.`;

  // Etiquetas del eje X: primer día, uno del medio y último, para que no se amontonen.
  const marcas = [...new Set([0, Math.floor((datos.length - 1) / 2), datos.length - 1])];

  return (
    <svg viewBox={`0 0 ${ANCHO} ${ALTO}`} role="img" aria-label={resumen} className="h-auto w-full">
      {[0, 0.5, 1].map((fraccion) => {
        const valor = eje * fraccion;
        return (
          <g key={fraccion}>
            <line
              x1={MARGEN.izq} x2={ANCHO - MARGEN.der} y1={y(valor)} y2={y(valor)}
              stroke="hsl(var(--border))" strokeWidth="1"
            />
            <text x={MARGEN.izq - 8} y={y(valor) + 4} textAnchor="end" fontSize="11" fill="hsl(var(--muted-foreground))">
              S/ {formatearNumero(valor)}
            </text>
          </g>
        );
      })}

      {datos.map((d, i) => {
        const altura = (d.total / eje) * altoUtil;
        const x = MARGEN.izq + i * paso + (paso - ancho) / 2;
        return (
          <g key={d.periodo}>
            <title>{`${textoDia(d.periodo)}: ${formatearSoles(d.total)} (${d.cantidad} ${d.cantidad === 1 ? 'venta' : 'ventas'})`}</title>
            {/* Zona de toque de todo el día, para que las barras bajas también muestren su detalle */}
            <rect x={MARGEN.izq + i * paso} y={MARGEN.arriba} width={paso} height={altoUtil} fill="transparent" />
            {d.total > 0 && (
              <rect
                x={x} y={y(d.total)} width={ancho} height={Math.max(altura, 1)} rx="2"
                fill="hsl(var(--chart-1))"
              />
            )}
          </g>
        );
      })}

      {marcas.map((i) => (
        <text
          key={i}
          x={MARGEN.izq + i * paso + paso / 2}
          y={ALTO - 8}
          textAnchor={i === 0 ? 'start' : i === datos.length - 1 ? 'end' : 'middle'}
          fontSize="11"
          fill="hsl(var(--muted-foreground))"
        >
          {textoDia(datos[i].periodo).slice(0, 5)}
        </text>
      ))}
    </svg>
  );
}
