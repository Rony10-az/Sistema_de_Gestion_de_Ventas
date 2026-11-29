'use client';

// Ventas por vendedor: una barra en CSS por vendedor, proporcional a su total (con IGV).
// vendedores: [{ vendedor_id, vendedor_nombre, cantidad, total }], ya de mayor a menor total.

import { formatearNumero, formatearSoles } from '@/lib/formato';

export function VentasPorVendedor({ vendedores }) {
  const maximo = Math.max(1, ...vendedores.map((v) => v.total));
  const suma = vendedores.reduce((acumulado, v) => acumulado + v.total, 0);

  return (
    <ul className="flex flex-col gap-4">
      {vendedores.map((v) => (
        <li key={v.vendedor_id} className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate font-medium">{v.vendedor_nombre}</span>
            <span className="shrink-0 font-medium tabular-nums">{formatearSoles(v.total)}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-white/[0.06]" aria-hidden="true">
            <div
              className="h-full rounded-full"
              style={{ width: `${(v.total / maximo) * 100}%`, background: 'hsl(var(--chart-3))' }}
            />
          </div>
          <p className="text-xs text-muted-foreground">
            {formatearNumero(v.cantidad)} {v.cantidad === 1 ? 'venta' : 'ventas'}
            {suma > 0 && ` · ${Math.round((v.total / suma) * 100)} % del total`}
          </p>
        </li>
      ))}
    </ul>
  );
}
