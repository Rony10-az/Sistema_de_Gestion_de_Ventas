import { CircleAlert } from 'lucide-react';

export function AlertaStock({ producto }) {
  if (!producto.activo || producto.stock > producto.stock_minimo) return null;
  const agotado = producto.stock === 0;

  return (
    <span className={`inline-flex w-fit items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-1 text-xs font-semibold ${agotado
      ? 'border-rose-400/30 bg-rose-400/10 text-rose-300'
      : 'border-amber-400/30 bg-amber-400/10 text-amber-200'}`}>
      <CircleAlert className="size-3.5" aria-hidden="true" /> {agotado ? 'Agotado' : 'Stock bajo'}
    </span>
  );
}
