'use client';

// Productos activos con stock igual o menor al mínimo (GET /productos?stockBajo=true).
// productos: la lista `data`. Cada fila enlaza al detalle del producto.

import Link from 'next/link';
import { Badge } from '@/components/ui/badge';

export function ListaStockBajo({ productos }) {
  return (
    <ul className="flex flex-col divide-y divide-white/10">
      {productos.map((p) => (
        <li key={p.id} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
          <div className="min-w-0">
            <Link href={`/productos/${p.id}`} className="block truncate text-sm font-medium hover:underline">
              {p.nombre}
            </Link>
            <p className="text-xs text-muted-foreground">{p.sku}</p>
          </div>
          <Badge variant="outline" className="shrink-0 border-amber-400/40 bg-amber-400/10 tabular-nums text-amber-200">
            {p.stock === 0 ? 'Sin stock' : `Stock ${p.stock}`} · mín. {p.stock_minimo}
          </Badge>
        </li>
      ))}
    </ul>
  );
}
