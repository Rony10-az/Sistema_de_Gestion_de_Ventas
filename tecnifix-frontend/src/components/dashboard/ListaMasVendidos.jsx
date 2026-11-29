'use client';

// Los productos más vendidos con una barra horizontal en CSS (proporcional a las unidades).
// productos: [{ producto_id, sku, nombre, unidades, subtotal }] (subtotal sin IGV).

import { formatearNumero, formatearSoles } from '@/lib/formato';

export function ListaMasVendidos({ productos }) {
  const maximo = Math.max(1, ...productos.map((p) => p.unidades));

  return (
    <ol className="flex flex-col gap-4">
      {productos.map((p, i) => (
        <li key={p.producto_id} className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate font-medium">
              {i + 1}. {p.nombre}
              <span className="ml-2 text-xs font-normal text-muted-foreground">{p.sku}</span>
            </span>
            <span className="shrink-0 tabular-nums">{formatearNumero(p.unidades)} u.</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-white/[0.06]" aria-hidden="true">
            <div
              className="h-full rounded-full"
              style={{ width: `${(p.unidades / maximo) * 100}%`, background: 'hsl(var(--chart-2))' }}
            />
          </div>
          <p className="text-xs text-muted-foreground">Vendido sin IGV: {formatearSoles(p.subtotal)}</p>
        </li>
      ))}
    </ol>
  );
}
