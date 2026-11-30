// Etiqueta con el estado de una venta: pagada o anulada.

import { Badge } from '@/components/ui/badge';

export function BadgeEstadoVenta({ estado }) {
  if (estado === 'anulada') {
    return <Badge variant="outline" className="border-rose-400/35 bg-rose-400/10 text-rose-200">Anulada</Badge>;
  }
  return (
    <Badge variant="outline" className="border-emerald-400/35 bg-emerald-400/10 text-emerald-200">Pagada</Badge>
  );
}
