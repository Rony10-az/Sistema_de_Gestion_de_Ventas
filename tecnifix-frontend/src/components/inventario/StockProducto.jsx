import { CircleAlert, CircleCheck, CircleX } from 'lucide-react';

const estados = {
  agotado: { texto: 'Agotado', Icono: CircleX, color: 'border-rose-400/30 bg-rose-400/10 text-rose-300' },
  bajo: { texto: 'Stock bajo', Icono: CircleAlert, color: 'border-amber-400/30 bg-amber-400/10 text-amber-200' },
  disponible: { texto: 'Disponible', Icono: CircleCheck, color: 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300' },
};

export function EstadoStock({ producto }) {
  if (!producto.activo) return null;
  const { stock, stock_minimo } = producto;
  const { texto, Icono, color } = stock === 0 ? estados.agotado : stock <= stock_minimo ? estados.bajo : estados.disponible;

  return (
    <span className={`inline-flex w-fit items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-1 text-xs font-semibold ${color}`}>
      <Icono className="size-3.5" aria-hidden="true" /> {texto}
    </span>
  );
}
