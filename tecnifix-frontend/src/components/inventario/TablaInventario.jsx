'use client';

import { Card } from '@/components/ui/card';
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
        {datos.pagina > 1 && <Paginacion {...datos} onCambiar={onCambiarPagina} />}
      </>
    );
  }

  return (
    <>
      <Card className="overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              {columnas.map(({ titulo, clase }) => <TableHead className={clase} key={titulo}>{titulo}</TableHead>)}
            </TableRow>
          </TableHeader>
          <TableBody>
            {datos.data.map((fila) => (
              <TableRow key={fila.id}>
                {columnas.map(({ titulo, clase, mostrar }) => (
                  <TableCell className={clase} key={titulo}>{mostrar(fila)}</TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
      {onCambiarPagina && <Paginacion {...datos} onCambiar={onCambiarPagina} />}
    </>
  );
}
