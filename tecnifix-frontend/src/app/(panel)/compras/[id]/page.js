'use client';

import { useCallback } from 'react';
import Link from 'next/link';
import { ReceiptText } from 'lucide-react';
import { EncabezadoInventario } from '@/components/inventario/EncabezadoInventario';
import { TablaInventario } from '@/components/inventario/TablaInventario';
import { useConsulta } from '@/components/inventario/useConsulta';
import { EstadoError, EstadoVacio, TablaCargando } from '@/components/ui/estados';
import { formatearFechaHora, formatearNumero, formatearSoles } from '@/lib/formato';
import { obtenerCompra } from '@/services/compras.service';

const columnas = [
  { titulo: 'Producto', principal: true, mostrar: (item) => <Link className="font-semibold hover:text-accent-foreground hover:underline" href={`/productos/${item.producto_id}`}>{item.producto_nombre}</Link> },
  { titulo: 'SKU', clase: 'whitespace-nowrap', mostrar: (item) => <span className="font-mono text-xs text-muted-foreground">{item.sku}</span> },
  { titulo: 'Cantidad', clase: 'md:text-right tabular-nums', mostrar: (item) => formatearNumero(item.cantidad) },
  { titulo: 'Costo unitario', clase: 'md:text-right whitespace-nowrap tabular-nums', mostrar: (item) => formatearSoles(item.costo_unitario) },
  { titulo: 'Subtotal', clase: 'md:text-right whitespace-nowrap tabular-nums font-semibold', mostrar: (item) => formatearSoles(item.subtotal) },
];

export default function DetalleCompraPage({ params }) {
  const id = params.id;
  const { datos, cargando, error, recargar } = useConsulta(useCallback(() => obtenerCompra(id), [id]));

  return (
    <>
      <EncabezadoInventario titulo={datos ? `Compra #${datos.id}` : 'Detalle de compra'}
        icono={ReceiptText} volver={{ href: '/compras', texto: 'Volver a compras' }} />
      {cargando && <TablaCargando filas={3} columnas={4} />}
      {error?.status === 404 && <EstadoVacio titulo="Compra no encontrada" />}
      {error && error.status !== 404 && <EstadoError mensaje={error.message} onReintentar={recargar} />}
      {datos && (
        <>
          <section className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(12rem,.4fr)]" aria-labelledby="titulo-compra">
            <div className="rounded-2xl border border-white/10 bg-[#171320] p-5">
              <h2 id="titulo-compra" className="mb-4 font-display text-xl font-semibold">Datos de la compra</h2>
              <dl className="grid gap-4 lg:grid-cols-3">
                {[
                  ['Proveedor', datos.proveedor_nombre], ['Registrado por', datos.usuario_nombre],
                  ['Fecha', formatearFechaHora(datos.fecha)],
                ].map(([etiqueta, valor]) => (
                  <div key={etiqueta} className="min-w-0"><dt className="text-sm text-muted-foreground">{etiqueta}</dt><dd className="break-words font-semibold">{valor}</dd></div>
                ))}
              </dl>
            </div>
            <dl className="grid content-center gap-1 rounded-2xl border border-primary/20 bg-[#1c1528] p-5">
              <dt className="text-sm text-muted-foreground">Total registrado</dt>
              <dd className="break-words font-display text-3xl font-semibold tabular-nums">{formatearSoles(datos.total)}</dd>
            </dl>
          </section>
          <section aria-labelledby="detalle-lineas" className="mt-8">
            <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="detalle-lineas" className="font-display text-2xl font-semibold">Productos recibidos</h2>
              <p className="text-sm text-muted-foreground">{formatearNumero(datos.items.length)} en esta compra</p>
            </div>
            <TablaInventario columnas={columnas} consulta={{ datos: { data: datos.items } }} vacio="La compra no tiene productos" />
          </section>
        </>
      )}
    </>
  );
}
