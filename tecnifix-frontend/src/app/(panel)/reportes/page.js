'use client';

// Página /reportes (solo admin; el layout del panel bloquea a los demás roles con lib/roles.js).
// Rango de fechas, total vendido, número de ventas, ticket promedio, ventas por día,
// ventas por vendedor y productos más vendidos. Cada bloque carga por separado.

import { useCallback, useState } from 'react';
import { ChartColumn, Printer, Receipt, Wallet } from 'lucide-react';
import { Bloque } from '@/components/dashboard/Bloque';
import { GraficoBarras, textoDia } from '@/components/dashboard/GraficoBarras';
import { TarjetaMetrica } from '@/components/dashboard/TarjetaMetrica';
import { useDatos } from '@/components/dashboard/useDatos';
import { FiltroRango } from '@/components/reportes/FiltroRango';
import { TablaMasVendidos } from '@/components/reportes/TablaMasVendidos';
import { VentasPorVendedor } from '@/components/reportes/VentasPorVendedor';
import estilos from '@/components/reportes/reportes.module.css';
import { Button } from '@/components/ui/button';
import { EncabezadoInventario } from '@/components/inventario/EncabezadoInventario';
import { formatearNumero, formatearSoles } from '@/lib/formato';
import { diasEntre, hoyLima, sumarDias } from '@/services/fechas-lima';
import { obtenerResumen, productosMasVendidos } from '@/services/reportes.service';

const LIMITE_PRODUCTOS = 10;

export default function ReportesPage() {
  // Rango aplicado: empieza en los últimos 30 días, hasta hoy (hora de Lima).
  const [rango, setRango] = useState(() => ({ desde: sumarDias(hoyLima(), -29), hasta: hoyLima() }));

  const consultarResumen = useCallback(() => obtenerResumen(rango), [rango]);
  const consultarProductos = useCallback(
    () => productosMasVendidos({ ...rango, limite: LIMITE_PRODUCTOS }),
    [rango],
  );
  const resumen = useDatos(consultarResumen);
  const productos = useDatos(consultarProductos);

  const textoRango = `Del ${textoDia(rango.desde)} al ${textoDia(rango.hasta)}`;
  const dias = diasEntre(rango.desde, rango.hasta) + 1;

  return (
    <div className={estilos.reporte}>
      <EncabezadoInventario
        icono={ChartColumn}
        titulo="Reportes"
        descripcion="Ventas pagadas del rango elegido. Las anuladas no suman."
      >
        <Button variant="outline" className={estilos.noImprimir} onClick={() => window.print()}>
          <Printer aria-hidden="true" />
          Imprimir
        </Button>
      </EncabezadoInventario>

      <p className={`${estilos.soloImprimir} mb-4 text-sm`}>
        {textoRango} ({dias} {dias === 1 ? 'día' : 'días'})
      </p>

      <div className={`${estilos.noImprimir} mb-5 rounded-xl border border-border bg-card p-4`}>
        <FiltroRango rango={rango} onAplicar={setRango} deshabilitado={resumen.cargando} />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <TarjetaMetrica
          titulo="Total vendido"
          destacada
          icono={Wallet}
          consulta={resumen}
          valor={(d) => formatearSoles(d.total_vendido)}
          nota={() => 'Con IGV'}
        />
        <TarjetaMetrica
          titulo="Número de ventas"
          icono={Receipt}
          consulta={resumen}
          valor={(d) => formatearNumero(d.numero_ventas)}
          nota={() => `En ${dias} ${dias === 1 ? 'día' : 'días'}`}
        />
        <TarjetaMetrica
          titulo="Ticket promedio"
          icono={ChartColumn}
          consulta={resumen}
          valor={(d) => formatearSoles(d.ticket_promedio)}
          nota={() => 'Total vendido ÷ número de ventas'}
        />
      </div>

      <div className="mt-6">
        <Bloque
          className={estilos.bloque}
          titulo="Ventas por día"
          descripcion={`${textoRango} · total con IGV`}
          consulta={resumen}
          vacio={(d) => d.numero_ventas === 0}
          textoVacio="No hubo ventas en este rango."
        >
          {(d) => (
            <>
              <GraficoBarras datos={d.ventas_por_dia} />
              <details className={`${estilos.noImprimir} rounded-lg border border-border p-3`}>
                <summary className="cursor-pointer rounded text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring">
                  Ver ventas por fecha
                </summary>
                <dl className="mt-2 grid max-h-52 gap-2 overflow-y-auto text-sm">
                  {d.ventas_por_dia.map((dia) => (
                    <div key={dia.periodo} className="flex justify-between gap-3 border-b border-border py-1">
                      <dt>{textoDia(dia.periodo)}</dt>
                      <dd className="text-right tabular-nums">{formatearSoles(dia.total)} · {formatearNumero(dia.cantidad)} ventas</dd>
                    </div>
                  ))}
                </dl>
              </details>
            </>
          )}
        </Bloque>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-5">
        <Bloque
          className={`${estilos.bloque} lg:col-span-2`}
          titulo="Ventas por vendedor"
          descripcion="De mayor a menor total, con IGV"
          consulta={resumen}
          vacio={(d) => d.ventas_por_vendedor.length === 0}
          textoVacio="No hubo ventas en este rango."
        >
          {(d) => <VentasPorVendedor vendedores={d.ventas_por_vendedor} />}
        </Bloque>

        <Bloque
          className={`${estilos.bloque} lg:col-span-3`}
          titulo="Productos más vendidos"
          descripcion={`Los ${LIMITE_PRODUCTOS} primeros por unidades vendidas`}
          consulta={productos}
          vacio={(d) => d.length === 0}
          textoVacio="No hubo ventas en este rango."
        >
          {(d) => <TablaMasVendidos productos={d} />}
        </Bloque>
      </div>
    </div>
  );
}
