'use client';

// Dashboard del vendedor: sus ventas de hoy (total y número), sus últimas ventas y "Nueva venta".
// El resumen de la API ya devuelve solo lo suyo; el id solo lo usa el mock para filtrar el historial.

import { useCallback } from 'react';
import Link from 'next/link';
import { LayoutDashboard, Plus, Receipt, Wallet } from 'lucide-react';
import { Bloque } from '@/components/dashboard/Bloque';
import { TablaUltimasVentas } from '@/components/dashboard/TablaUltimasVentas';
import { TarjetaMetrica } from '@/components/dashboard/TarjetaMetrica';
import { useDatos } from '@/components/dashboard/useDatos';
import { Button } from '@/components/ui/button';
import { EncabezadoInventario } from '@/components/inventario/EncabezadoInventario';
import { formatearNumero, formatearSoles } from '@/lib/formato';
import { hoyLima } from '@/services/fechas-lima';
import { obtenerResumen } from '@/services/reportes.service';
import { listarVentas } from '@/services/ventas.service';

const consultarHoy = () => obtenerResumen({ desde: hoyLima(), hasta: hoyLima() });

export function DashboardVendedor({ usuario }) {
  const consultarUltimas = useCallback(() => listarVentas({ limite: 5, vendedor_id: usuario.id }), [usuario.id]);
  const hoy = useDatos(consultarHoy);
  const ultimas = useDatos(consultarUltimas);

  return (
    <>
      <EncabezadoInventario icono={LayoutDashboard} titulo="Dashboard" descripcion={`${usuario.nombre} · Tus ventas de hoy`}>
        <Button asChild>
          <Link href="/ventas/nueva">
            <Plus aria-hidden="true" />
            Nueva venta
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/ventas">Ver mis ventas</Link>
        </Button>
      </EncabezadoInventario>

      <div className="grid gap-4 sm:grid-cols-2">
        <TarjetaMetrica
          titulo="Mis ventas de hoy"
          destacada
          icono={Wallet}
          consulta={hoy}
          valor={(d) => formatearSoles(d.total_vendido)}
          nota={(d) => `Ticket promedio ${formatearSoles(d.ticket_promedio)}`}
        />
        <TarjetaMetrica
          titulo="Ventas registradas hoy"
          icono={Receipt}
          consulta={hoy}
          valor={(d) => formatearNumero(d.numero_ventas)}
          nota={() => 'Sin contar las anuladas'}
        />
      </div>

      <div className="mt-6">
        <Bloque
          titulo="Mis últimas ventas"
          consulta={ultimas}
          vacio={(d) => d.data.length === 0}
          textoVacio="Todavía no has registrado ventas. Empieza con una nueva venta."
          accion={
            <Button asChild variant="ghost" size="sm">
              <Link href="/ventas">Ver todas</Link>
            </Button>
          }
        >
          {(d) => <TablaUltimasVentas ventas={d.data} />}
        </Bloque>
      </div>
    </>
  );
}
