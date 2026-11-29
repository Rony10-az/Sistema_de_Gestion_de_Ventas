'use client';

import { cn } from '@/lib/utils';
import { EstadoError, EstadoVacio, TablaCargando } from '@/components/ui/estados';
import { Paginacion } from '@/components/ui/paginacion';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

export function TablaInventario({ columnas, consulta, onCambiarPagina, vacio = 'No hay registros', descripcionVacio }) {
  const { datos, error, cargando, recargar } = consulta;
  if (cargando) return <TablaCargando columnas={columnas.length} />;
  if (error) return <EstadoError mensaje={error.message} onReintentar={recargar} />;

  if (!datos.data.length) {
    return (
      <>
        <EstadoVacio titulo={vacio} descripcion={descripcionVacio} />
        {datos.pagina > 1 && onCambiarPagina && <Paginacion {...datos} onCambiar={onCambiarPagina} />}
      </>
    );
  }

  const principal = columnas.find((columna) => columna.principal) ?? columnas[0];

  return (
    <>
      <div className="hidden overflow-hidden rounded-2xl border border-white/10 bg-[#171320] md:block">
        <Table>
          <TableHeader className="bg-white/[0.04]">
            <TableRow>
              {columnas.map(({ titulo, clase }) => <TableHead className={cn('px-4', clase)} key={titulo}>{titulo}</TableHead>)}
            </TableRow>
          </TableHeader>
          <TableBody>
            {datos.data.map((fila) => (
              <TableRow key={fila.id}>
                {columnas.map(({ titulo, clase, mostrar }) => (
                  <TableCell className={cn('px-4 py-3.5', clase)} key={titulo}>{mostrar(fila)}</TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <ul className="grid gap-3 md:hidden" aria-label="Resultados">
        {datos.data.map((fila) => (
          <li key={fila.id} className="min-w-0 rounded-xl border border-white/10 bg-[#171320] p-4">
            <div className="break-words font-display text-lg font-semibold">{principal.mostrar(fila)}</div>
            {columnas.length > 1 && (
              <dl className="mt-3 grid grid-cols-2 gap-3 border-t border-white/10 pt-3">
                {columnas.filter((columna) => columna !== principal).map(({ titulo, mostrar, anchoMovil }) => (
                  <div key={titulo} className={cn('min-w-0 break-words', anchoMovil && 'col-span-2')}>
                    <dt className="mb-1 text-xs font-semibold text-muted-foreground">{titulo}</dt>
                    <dd className="text-sm">{mostrar(fila)}</dd>
                  </div>
                ))}
              </dl>
            )}
          </li>
        ))}
      </ul>
      {onCambiarPagina && <Paginacion {...datos} onCambiar={onCambiarPagina} />}
    </>
  );
}
