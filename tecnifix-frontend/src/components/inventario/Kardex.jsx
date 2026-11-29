'use client';

import { useCallback, useState } from 'react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { formatearFechaHora, formatearNumero } from '@/lib/formato';
import { listarMovimientos } from '@/services/productos.service';
import { TablaInventario } from './TablaInventario';
import { useConsulta } from './useConsulta';

const tipos = { entrada: 'Entrada', salida: 'Salida', ajuste: 'Ajuste' };

function referencia(movimiento) {
  if (!movimiento.referencia) return '—';
  const [tipo, codigo] = movimiento.referencia.split(':');
  return tipo === 'compra'
    ? <Link href={`/compras/${codigo}`} className="underline underline-offset-2">Compra #{codigo}</Link>
    : movimiento.referencia.replace(/^venta:/, '');
}

const columnas = [
  { titulo: 'Fecha', clase: 'whitespace-nowrap', mostrar: (m) => formatearFechaHora(m.fecha) },
  { titulo: 'Tipo', mostrar: (m) => <Badge variant="outline">{tipos[m.tipo] ?? m.tipo}</Badge> },
  { titulo: 'Cantidad', mostrar: (m) => `${m.cantidad > 0 ? '+' : ''}${formatearNumero(m.cantidad)}` },
  { titulo: 'Stock resultante', mostrar: (m) => formatearNumero(m.stock_resultante) },
  { titulo: 'Referencia', mostrar: referencia },
  { titulo: 'Motivo', mostrar: (m) => m.motivo || '—' },
  { titulo: 'Registrado por', mostrar: (m) => m.usuario_nombre || '—' },
];

export function Kardex({ productoId }) {
  const [pagina, setPagina] = useState(1);
  const consulta = useConsulta(useCallback(() => listarMovimientos(productoId, { pagina }), [productoId, pagina]));
  return (
    <section aria-labelledby="titulo-kardex" className="mt-8">
      <h2 id="titulo-kardex" className="mb-4 font-display text-xl font-semibold">Kardex</h2>
      <TablaInventario columnas={columnas} consulta={consulta} onCambiarPagina={setPagina} vacio="Este producto todavía no tiene movimientos" />
    </section>
  );
}
