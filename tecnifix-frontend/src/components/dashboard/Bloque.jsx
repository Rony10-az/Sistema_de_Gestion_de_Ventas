'use client';

// Panel del dashboard con título y sus tres estados: cargando, vacío y error (con "Reintentar").
// <Bloque titulo="..." descripcion="..." consulta={useDatos(...)} vacio={(datos) => datos.length === 0}
//   textoVacio="..." accion={<Link>...</Link>}>{(datos) => <Contenido datos={datos} />}</Bloque>

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { TablaCargando } from '@/components/ui/estados';
import { cn } from '@/lib/utils';

export function ErrorBloque({ error, onReintentar }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm">
      <p>{error?.message || 'No se pudieron cargar los datos'}</p>
      {onReintentar && (
        <Button variant="outline" size="sm" onClick={onReintentar}>
          Reintentar
        </Button>
      )}
    </div>
  );
}

export function Bloque({ titulo, descripcion, consulta, vacio, textoVacio = 'Sin datos por ahora.', accion, className, children }) {
  const { datos, cargando, error, recargar } = consulta;
  const sinDatos = !cargando && !error && datos != null && vacio?.(datos);

  return (
    <Card className={cn('flex min-w-0 flex-col gap-4 border-border bg-card p-4 sm:p-5', className)}>
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border pb-3">
        <div className="min-w-0">
          <h2 className="font-display text-lg font-semibold leading-tight">{titulo}</h2>
          {descripcion && <p className="mt-1 text-xs text-muted-foreground">{descripcion}</p>}
        </div>
        {accion}
      </div>

      {cargando && <TablaCargando filas={3} columnas={2} />}
      {!cargando && error && <ErrorBloque error={error} onReintentar={recargar} />}
      {sinDatos && <p className="rounded-xl border border-dashed border-white/10 px-4 py-6 text-center text-sm text-muted-foreground">{textoVacio}</p>}
      {!cargando && !error && datos != null && !sinDatos && children(datos)}
    </Card>
  );
}
