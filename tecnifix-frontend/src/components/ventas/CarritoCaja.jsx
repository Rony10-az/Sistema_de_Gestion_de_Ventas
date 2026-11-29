'use client';

// Carrito de la caja. Cada línea: producto, precio unitario (el del producto, no editable),
// cantidad (de 1 hasta el stock), subtotal y quitar.
// items: [{ producto_id, sku, nombre, precio_venta, stock, cantidad }]

import { Minus, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatearSoles } from '@/lib/formato';

export function CarritoCaja({ items, onCambiarCantidad, onQuitar, deshabilitado }) {
  function escribir(item, texto) {
    const numero = parseInt(texto, 10);
    if (Number.isNaN(numero)) return;
    if (numero > item.stock) toast.error(`Solo hay ${item.stock} en stock de ${item.nombre}`);
    onCambiarCantidad(item.producto_id, Math.min(Math.max(numero, 1), item.stock));
  }

  if (items.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-white/10 px-4 py-6 text-center text-sm text-muted-foreground">
        El carrito está vacío. Toca un producto para agregarlo.
      </p>
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {items.map((item) => (
        <li key={item.producto_id} className="flex flex-col gap-2 rounded-xl border border-white/10 bg-white/[0.02] p-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-sm font-medium leading-snug">{item.nombre}</p>
              <p className="text-xs text-muted-foreground">
                {item.sku} · {formatearSoles(item.precio_venta)} c/u · stock {item.stock}
              </p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-8 shrink-0"
              onClick={() => onQuitar(item.producto_id)}
              disabled={deshabilitado}
              aria-label={`Quitar ${item.nombre}`}
            >
              <Trash2 aria-hidden="true" />
            </Button>
          </div>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="size-8"
                onClick={() => onCambiarCantidad(item.producto_id, item.cantidad - 1)}
                disabled={deshabilitado || item.cantidad <= 1}
                aria-label={`Una unidad menos de ${item.nombre}`}
              >
                <Minus aria-hidden="true" />
              </Button>
              <Input
                type="number"
                inputMode="numeric"
                min={1}
                max={item.stock}
                value={item.cantidad}
                onChange={(e) => escribir(item, e.target.value)}
                disabled={deshabilitado}
                aria-label={`Cantidad de ${item.nombre}`}
                className="h-8 w-16 text-center tabular-nums"
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="size-8"
                onClick={() => onCambiarCantidad(item.producto_id, item.cantidad + 1)}
                disabled={deshabilitado || item.cantidad >= item.stock}
                aria-label={`Una unidad más de ${item.nombre}`}
              >
                <Plus aria-hidden="true" />
              </Button>
            </div>
            <p className="font-medium tabular-nums">{formatearSoles(item.cantidad * item.precio_venta)}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
