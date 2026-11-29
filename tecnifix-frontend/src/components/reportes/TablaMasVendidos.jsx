'use client';

// Tabla de los productos más vendidos del rango.
// productos: [{ producto_id, sku, nombre, unidades, subtotal }] (subtotal sin IGV), del que más vendió al que menos.

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatearNumero, formatearSoles } from '@/lib/formato';

export function TablaMasVendidos({ productos }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-10">#</TableHead>
          <TableHead>Producto</TableHead>
          <TableHead className="text-right">Unidades</TableHead>
          <TableHead className="text-right">Vendido sin IGV</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {productos.map((p, i) => (
          <TableRow key={p.producto_id}>
            <TableCell className="tabular-nums text-muted-foreground">{i + 1}</TableCell>
            <TableCell className="font-medium">
              {p.nombre}
              <span className="block text-xs font-normal text-muted-foreground">{p.sku}</span>
            </TableCell>
            <TableCell className="text-right tabular-nums">{formatearNumero(p.unidades)}</TableCell>
            <TableCell className="text-right tabular-nums">{formatearSoles(p.subtotal)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
