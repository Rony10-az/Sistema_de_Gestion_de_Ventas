'use client';

// Las últimas ventas: comprobante (enlace al detalle), fecha en hora de Lima, cliente, total y estado.
// ventas: la lista `data` de GET /ventas. mostrarVendedor: solo para el admin.

import Link from 'next/link';
import { BadgeEstadoVenta } from '@/components/ventas/BadgeEstadoVenta';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatearSoles } from '@/lib/formato';
import { formatearFechaHoraLima } from '@/services/fechas-lima';

export function TablaUltimasVentas({ ventas, mostrarVendedor = false }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Comprobante</TableHead>
          <TableHead className="hidden sm:table-cell">Fecha</TableHead>
          <TableHead>Cliente</TableHead>
          {mostrarVendedor && <TableHead className="hidden lg:table-cell">Vendedor</TableHead>}
          <TableHead className="text-right">Total</TableHead>
          <TableHead>Estado</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {ventas.map((v) => (
          <TableRow key={v.id}>
            <TableCell className="whitespace-nowrap font-medium tabular-nums">
              <Link href={`/ventas/${v.id}`} className="hover:underline">
                {v.serie_numero}
              </Link>
            </TableCell>
            <TableCell className="hidden whitespace-nowrap sm:table-cell">{formatearFechaHoraLima(v.fecha)}</TableCell>
            <TableCell>{v.cliente_nombre || <span className="text-muted-foreground">Sin cliente</span>}</TableCell>
            {mostrarVendedor && <TableCell className="hidden lg:table-cell">{v.vendedor_nombre}</TableCell>}
            <TableCell className="text-right tabular-nums">{formatearSoles(v.total)}</TableCell>
            <TableCell>
              <BadgeEstadoVenta estado={v.estado} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
