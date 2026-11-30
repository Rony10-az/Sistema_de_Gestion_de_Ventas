'use client';

// Tarjeta con una cifra grande. Recibe el resultado de useDatos y dos funciones que
// sacan el valor y la nota de los datos. Muestra cargando y error por su cuenta.

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

export function TarjetaMetrica({ titulo, icono: Icono, consulta, valor, nota, destacada = false }) {
  const { datos, cargando, error, recargar } = consulta;

  return (
    <Card className={cn('min-w-0 space-y-2 border-border bg-card p-4 sm:p-5', destacada && 'border-accent-foreground/30 bg-accent')}>
      <div className="flex items-center gap-3">
        {Icono && <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-background/50 text-accent-foreground">
          <Icono className="size-4" aria-hidden="true" />
        </span>}
        <p className="text-sm font-semibold text-foreground">{titulo}</p>
      </div>

      {cargando && <Skeleton className="h-9 w-32" role="status" aria-label="Cargando" />}

      {!cargando && error && (
        <div role="alert" className="flex items-center justify-between gap-2 text-sm">
          <span className="text-muted-foreground">No disponible</span>
          <Button variant="outline" size="sm" onClick={recargar}>
            Reintentar
          </Button>
        </div>
      )}

      {!cargando && !error && datos != null && (
        <>
          <p className="break-words font-display text-3xl font-semibold tabular-nums">{valor(datos)}</p>
          {nota && <p className="text-xs text-muted-foreground">{nota(datos)}</p>}
        </>
      )}
    </Card>
  );
}
