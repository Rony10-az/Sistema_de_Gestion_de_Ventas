'use client';

import { useCallback, useState } from 'react';
import Link from 'next/link';
import { ArrowDownLeft, ArrowUpRight, SlidersHorizontal } from 'lucide-react';
import { formatearFechaHora, formatearNumero } from '@/lib/formato';
import { listarMovimientos } from '@/services/productos.service';
import { TablaInventario } from './TablaInventario';
import { useConsulta } from './useConsulta';

const tipos = {
  entrada: { texto: 'Entrada', Icono: ArrowDownLeft, clase: 'bg-emerald-400/10 text-emerald-200' },
  salida: { texto: 'Salida', Icono: ArrowUpRight, clase: 'bg-rose-400/10 text-rose-200' },
  ajuste: { texto: 'Ajuste', Icono: SlidersHorizontal, clase: 'bg-violet-400/10 text-violet-200' },
};

function TipoMovimiento({ tipo }) {
  const { texto, Icono, clase } = tipos[tipo] ?? tipos.ajuste;
  return <span className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm ${clase}`}>
    <Icono className="size-4" aria-hidden="true" /> {texto}
  </span>;
}

function referencia(movimiento) {
  if (!movimiento.referencia) return '—';
  const [tipo, codigo] = movimiento.referencia.split(':');
  return tipo === 'compra'
    ? <Link href={`/compras/${codigo}`} className="underline underline-offset-2">Compra #{codigo}</Link>
    : movimiento.referencia.replace(/^venta:/, '');
}

const columnas = [
  { titulo: 'Fecha', clase: 'whitespace-nowrap', mostrar: (m) => formatearFechaHora(m.fecha) },
  { titulo: 'Tipo', principal: true, mostrar: (m) => <TipoMovimiento tipo={m.tipo} /> },
  { titulo: 'Cantidad', clase: 'md:text-right tabular-nums', mostrar: (m) => `${m.cantidad > 0 ? '+' : ''}${formatearNumero(m.cantidad)}` },
  { titulo: 'Stock resultante', clase: 'md:text-right tabular-nums', mostrar: (m) => formatearNumero(m.stock_resultante) },
  { titulo: 'Referencia', mostrar: referencia },
  { titulo: 'Motivo', anchoMovil: true, mostrar: (m) => m.motivo || '—' },
  { titulo: 'Registrado por', mostrar: (m) => m.usuario_nombre || '—' },
];

export function Kardex({ productoId }) {
  const [pagina, setPagina] = useState(1);
  const consulta = useConsulta(useCallback(() => listarMovimientos(productoId, { pagina }), [productoId, pagina]));
  return (
    <section aria-labelledby="titulo-kardex" className="mt-8">
      <div className="mb-4">
        <h2 id="titulo-kardex" className="font-display text-2xl font-semibold">Kardex</h2>
        <p className="mt-1 text-sm text-muted-foreground">Entradas, salidas y ajustes, del más reciente al más antiguo.</p>
      </div>
      <TablaInventario columnas={columnas} consulta={consulta} onCambiarPagina={setPagina} vacio="Este producto todavía no tiene movimientos" />
    </section>
  );
}
