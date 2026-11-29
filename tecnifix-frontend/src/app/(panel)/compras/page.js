'use client';

import { useCallback, useState } from 'react';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { TablaInventario } from '@/components/inventario/TablaInventario';
import { useConsulta } from '@/components/inventario/useConsulta';
import { Buscador } from '@/components/ui/buscador';
import { Button } from '@/components/ui/button';
import { EncabezadoPagina } from '@/components/ui/encabezado-pagina';
import { formatearFechaHora, formatearSoles } from '@/lib/formato';
import { listarCompras } from '@/services/compras.service';

const columnas = [
  { titulo: 'Compra', mostrar: (c) => <Link className="font-semibold hover:underline" href={`/compras/${c.id}`}>#{c.id}</Link> },
  { titulo: 'Fecha', clase: 'whitespace-nowrap', mostrar: (c) => formatearFechaHora(c.fecha) },
  { titulo: 'Proveedor', mostrar: (c) => c.proveedor_nombre },
  { titulo: 'Registrado por', mostrar: (c) => c.usuario_nombre },
  { titulo: 'Total', clase: 'text-right whitespace-nowrap', mostrar: (c) => formatearSoles(c.total) },
];

export default function ComprasPage() {
  const [pagina, setPagina] = useState(1);
  const [buscar, setBuscar] = useState('');
  const consulta = useConsulta(useCallback(() => listarCompras({ buscar, pagina }), [buscar, pagina]));
  const buscarCompras = useCallback((texto) => {
    setBuscar(texto);
    setPagina(1);
  }, []);
  return (
    <>
      <EncabezadoPagina titulo="Compras" descripcion="Consulta las entradas de inventario por proveedor.">
        <Button asChild><Link href="/compras/nueva"><Plus className="size-4" aria-hidden="true" />Nueva compra</Link></Button>
      </EncabezadoPagina>
      <div className="mb-5"><Buscador placeholder="Buscar por proveedor" onBuscar={buscarCompras} /></div>
      <TablaInventario consulta={consulta} columnas={columnas} onCambiarPagina={setPagina} vacio="No se encontraron compras" />
    </>
  );
}
