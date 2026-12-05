import { Package } from 'lucide-react';
import { cn } from '../../lib/utils';

export function SinFotoProducto({ className, mostrarTexto = false }) {
  return (
    <span className={cn('flex size-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-primary/15 to-black text-accent-foreground', className)}>
      <Package className="size-1/3 max-h-20 max-w-20" strokeWidth={1.2} aria-hidden="true" />
      {mostrarTexto && <span className="text-sm text-muted-foreground">Sin foto disponible</span>}
    </span>
  );
}
