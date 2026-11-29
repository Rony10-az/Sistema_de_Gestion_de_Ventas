'use client';

// Tarjeta con una cifra grande. Recibe el resultado de useDatos y dos funciones que
// sacan el valor y la nota de los datos. Muestra cargando y error por su cuenta.

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export function TarjetaMetrica({ titulo, icono: Icono, consulta, valor, nota }) {
  const { datos, cargando, error, recargar } = consulta;

  return (
    <Card className="flex flex-col gap-2 p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">{titulo}</p>
        {Icono && <Icono className="size-4 text-accent-foreground" aria-hidden="true" />}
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
          <p className="font-display text-3xl font-semibold tabular-nums">{valor(datos)}</p>
          {nota && <p className="text-xs text-muted-foreground">{nota(datos)}</p>}
        </>
      )}
    </Card>
  );
}
