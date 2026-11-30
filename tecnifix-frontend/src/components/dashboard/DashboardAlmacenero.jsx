'use client';

// Dashboard del almacenero: productos con stock bajo, últimas compras y "Registrar compra".
// Usa los services de inventario de Gabriel (solo los importa).

import Link from 'next/link';
import { Boxes, Plus, Truck, TriangleAlert } from 'lucide-react';
import { Bloque } from '@/components/dashboard/Bloque';
import { ListaStockBajo } from '@/components/dashboard/ListaStockBajo';
import { TarjetaMetrica } from '@/components/dashboard/TarjetaMetrica';
import { useDatos } from '@/components/dashboard/useDatos';
import { Button } from '@/components/ui/button';
import { EncabezadoInventario } from '@/components/inventario/EncabezadoInventario';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatearNumero, formatearSoles } from '@/lib/formato';
import { formatearFechaHoraLima } from '@/services/fechas-lima';
import { listarCompras } from '@/services/compras.service';
import { listarProductos } from '@/services/productos.service';

const consultarStockBajo = () => listarProductos({ stockBajo: true, limite: 5 });
const consultarCompras = () => listarCompras({ limite: 5 });

export function DashboardAlmacenero({ usuario }) {
  const stockBajo = useDatos(consultarStockBajo);
  const compras = useDatos(consultarCompras);

  return (
    <>
      <EncabezadoInventario icono={Boxes} titulo="Dashboard" descripcion={`${usuario.nombre} · Reposición y compras`}>
        <Button asChild>
          <Link href="/compras/nueva">
            <Plus aria-hidden="true" />
            Registrar compra
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/productos">Ver productos</Link>
        </Button>
      </EncabezadoInventario>

      <div className="grid gap-4 sm:grid-cols-2">
        <TarjetaMetrica
          titulo="Productos con stock bajo"
          destacada
          icono={TriangleAlert}
          consulta={stockBajo}
          valor={(d) => formatearNumero(d.total)}
          nota={() => 'En su stock mínimo o por debajo'}
        />
        <TarjetaMetrica
          titulo="Compras registradas"
          icono={Truck}
          consulta={compras}
          valor={(d) => formatearNumero(d.total)}
          nota={() => 'Entre todas las fechas'}
        />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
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

        <Bloque
          titulo="Últimas compras"
          consulta={compras}
          vacio={(d) => d.data.length === 0}
          textoVacio="Aún no hay compras registradas."
          accion={
            <Button asChild variant="ghost" size="sm">
              <Link href="/compras">Ver todas</Link>
            </Button>
          }
        >
          {(d) => (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Compra</TableHead>
                  <TableHead className="hidden sm:table-cell">Fecha</TableHead>
                  <TableHead>Proveedor</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {d.data.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="whitespace-nowrap font-medium">
                      <Link href={`/compras/${c.id}`} className="hover:underline">
                        Compra #{c.id}
                      </Link>
                    </TableCell>
                    <TableCell className="hidden whitespace-nowrap sm:table-cell">{formatearFechaHoraLima(c.fecha)}</TableCell>
                    <TableCell>{c.proveedor_nombre}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatearSoles(c.total)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Bloque>
      </div>
    </>
  );
}
