'use client';

// Dashboard del administrador: vendido hoy y en el mes, ventas de hoy, stock bajo,
// ventas por día, 5 más vendidos y últimas ventas. Cada bloque carga por separado.

import Link from 'next/link';
import { CalendarDays, LayoutDashboard, Plus, Receipt, TriangleAlert, Wallet } from 'lucide-react';
import { Bloque } from '@/components/dashboard/Bloque';
import { GraficoBarras, textoDia } from '@/components/dashboard/GraficoBarras';
import { ListaMasVendidos } from '@/components/dashboard/ListaMasVendidos';
import { ListaStockBajo } from '@/components/dashboard/ListaStockBajo';
import { TablaUltimasVentas } from '@/components/dashboard/TablaUltimasVentas';
import { TarjetaMetrica } from '@/components/dashboard/TarjetaMetrica';
import { useDatos } from '@/components/dashboard/useDatos';
import { Button } from '@/components/ui/button';
import { EncabezadoInventario } from '@/components/inventario/EncabezadoInventario';
import { formatearNumero, formatearSoles } from '@/lib/formato';
import { inicioDeMes, hoyLima } from '@/services/fechas-lima';
import { listarProductos } from '@/services/productos.service';
import { obtenerResumen, productosMasVendidos } from '@/services/reportes.service';
import { listarVentas } from '@/services/ventas.service';

// Consultas fuera del componente: así son estables y no se repiten en cada render.
const consultarHoy = () => obtenerResumen({ desde: hoyLima(), hasta: hoyLima() });
const consultarMes = () => obtenerResumen({ desde: inicioDeMes(hoyLima()), hasta: hoyLima() });
const consultarUltimosDias = () => obtenerResumen();
const consultarMasVendidos = () => productosMasVendidos({ limite: 5 });
const consultarStockBajo = () => listarProductos({ stockBajo: true, limite: 5 });
const consultarUltimasVentas = () => listarVentas({ limite: 5 });

const plural = (n, uno, varios) => `${formatearNumero(n)} ${n === 1 ? uno : varios}`;

export function DashboardAdmin({ usuario }) {
  const hoy = useDatos(consultarHoy);
  const mes = useDatos(consultarMes);
  const ultimosDias = useDatos(consultarUltimosDias);
  const masVendidos = useDatos(consultarMasVendidos);
  const stockBajo = useDatos(consultarStockBajo);
  const ultimasVentas = useDatos(consultarUltimasVentas);

  const rango = (d) => `Del ${textoDia(d.desde)} al ${textoDia(d.hasta)}`;

  return (
    <>
      <EncabezadoInventario icono={LayoutDashboard} titulo="Dashboard" descripcion={`${usuario.nombre} · Ventas e inventario del negocio`}>
        <Button asChild>
          <Link href="/ventas/nueva">
            <Plus aria-hidden="true" />
            Nueva venta
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/ventas">Ver ventas</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/reportes">Ver reportes</Link>
        </Button>
      </EncabezadoInventario>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <TarjetaMetrica
          titulo="Vendido hoy"
          destacada
          icono={Wallet}
          consulta={hoy}
          valor={(d) => formatearSoles(d.total_vendido)}
          nota={(d) => `Ticket promedio ${formatearSoles(d.ticket_promedio)}`}
        />
        <TarjetaMetrica
          titulo="Vendido en el mes"
          icono={CalendarDays}
          consulta={mes}
          valor={(d) => formatearSoles(d.total_vendido)}
          nota={(d) => `${plural(d.numero_ventas, 'venta', 'ventas')} desde el ${textoDia(d.desde)}`}
        />
        <TarjetaMetrica
          titulo="Ventas de hoy"
          icono={Receipt}
          consulta={hoy}
          valor={(d) => formatearNumero(d.numero_ventas)}
          nota={() => 'Sin contar las anuladas'}
        />
        <TarjetaMetrica
          titulo="Productos con stock bajo"
          icono={TriangleAlert}
          consulta={stockBajo}
          valor={(d) => formatearNumero(d.total)}
          nota={() => 'En su stock mínimo o por debajo'}
        />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Bloque
          className="lg:col-span-2"
          titulo="Ventas por día"
          descripcion={ultimosDias.datos ? `${rango(ultimosDias.datos)} · total con IGV` : 'Últimos 30 días'}
          consulta={ultimosDias}
          vacio={(d) => d.numero_ventas === 0}
          textoVacio="No hubo ventas en este rango."
        >
          {(d) => <GraficoBarras datos={d.ventas_por_dia} />}
        </Bloque>

        <Bloque
          titulo="Más vendidos"
          descripcion="Los 5 productos con más unidades en los últimos 30 días"
          consulta={masVendidos}
          vacio={(d) => d.length === 0}
          textoVacio="Todavía no hay ventas en este rango."
        >
          {(d) => <ListaMasVendidos productos={d} />}
        </Bloque>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Bloque
          className="lg:col-span-2"
          titulo="Últimas ventas"
          consulta={ultimasVentas}
          vacio={(d) => d.data.length === 0}
          textoVacio="Aún no hay ventas registradas."
          accion={
            <Button asChild variant="ghost" size="sm">
              <Link href="/ventas">Ver todas</Link>
            </Button>
          }
        >
          {(d) => <TablaUltimasVentas ventas={d.data} mostrarVendedor />}
        </Bloque>

        <Bloque
          titulo="Stock bajo"
          descripcion="Productos por reponer"
          consulta={stockBajo}
          vacio={(d) => d.data.length === 0}
          textoVacio="Todos los productos tienen stock suficiente."
          accion={
            <Button asChild variant="ghost" size="sm">
              <Link href="/productos">Ver productos</Link>
            </Button>
          }
        >
          {(d) => <ListaStockBajo productos={d.data} />}
        </Bloque>
      </div>
    </>
  );
}
