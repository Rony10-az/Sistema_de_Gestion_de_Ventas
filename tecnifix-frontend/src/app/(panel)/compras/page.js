'use client';

import { useCallback, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Plus, ShoppingBag } from 'lucide-react';
import { EncabezadoInventario } from '@/components/inventario/EncabezadoInventario';
import { TablaInventario } from '@/components/inventario/TablaInventario';
import { useConsulta } from '@/components/inventario/useConsulta';
import { Buscador } from '@/components/ui/buscador';
import { Button } from '@/components/ui/button';
import { formatearFechaHora, formatearSoles } from '@/lib/formato';
import { listarCompras } from '@/services/compras.service';

const columnas = [
  { titulo: 'Compra', principal: true, mostrar: (c) => (
    <Link className="inline-flex items-center gap-2 font-semibold hover:text-accent-foreground hover:underline" href={`/compras/${c.id}`}>
      Compra #{c.id} <ArrowUpRight className="size-3.5 text-accent-foreground" aria-hidden="true" />
    </Link>
  ) },
  { titulo: 'Fecha', clase: 'whitespace-nowrap', mostrar: (c) => formatearFechaHora(c.fecha) },
  { titulo: 'Proveedor', mostrar: (c) => c.proveedor_nombre },
  { titulo: 'Registrado por', mostrar: (c) => c.usuario_nombre },
  { titulo: 'Total', clase: 'md:text-right whitespace-nowrap tabular-nums font-semibold', mostrar: (c) => formatearSoles(c.total) },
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
      <EncabezadoInventario titulo="Compras" icono={ShoppingBag} descripcion="Consulta las entradas de inventario por proveedor.">
        <Button asChild className="rounded-lg normal-case tracking-normal"><Link href="/compras/nueva"><Plus aria-hidden="true" /> Nueva compra</Link></Button>
      </EncabezadoInventario>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#171320] p-4">
        <Buscador placeholder="Buscar por proveedor" onBuscar={buscarCompras} />
        <span aria-live="polite" className="text-sm text-muted-foreground">
          {consulta.datos && `${consulta.datos.total} en el historial`}
        </span>
      </div>
      <TablaInventario consulta={consulta} columnas={columnas} onCambiarPagina={setPagina} vacio="No se encontraron compras" />
    </>
  );
}
