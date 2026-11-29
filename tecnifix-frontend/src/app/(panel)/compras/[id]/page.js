'use client';

import { useCallback } from 'react';
import Link from 'next/link';
import { TablaInventario } from '@/components/inventario/TablaInventario';
import { useConsulta } from '@/components/inventario/useConsulta';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EncabezadoPagina } from '@/components/ui/encabezado-pagina';
import { EstadoError, EstadoVacio, TablaCargando } from '@/components/ui/estados';
import { formatearFechaHora, formatearNumero, formatearSoles } from '@/lib/formato';
import { obtenerCompra } from '@/services/compras.service';

const columnas = [
  { titulo: 'SKU', clase: 'whitespace-nowrap font-mono', mostrar: (item) => item.sku },
  { titulo: 'Producto', mostrar: (item) => <Link className="hover:underline" href={`/productos/${item.producto_id}`}>{item.producto_nombre}</Link> },
  { titulo: 'Cantidad', clase: 'text-right', mostrar: (item) => formatearNumero(item.cantidad) },
  { titulo: 'Costo unitario', clase: 'text-right whitespace-nowrap', mostrar: (item) => formatearSoles(item.costo_unitario) },
  { titulo: 'Subtotal', clase: 'text-right whitespace-nowrap', mostrar: (item) => formatearSoles(item.subtotal) },
];

export default function DetalleCompraPage({ params }) {
  const id = params.id;
  const { datos, cargando, error, recargar } = useConsulta(useCallback(() => obtenerCompra(id), [id]));

  return (
    <>
      <EncabezadoPagina titulo={datos ? `Compra #${datos.id}` : 'Detalle de compra'}>
        <Button asChild variant="outline"><Link href="/compras">Volver a compras</Link></Button>
      </EncabezadoPagina>
      {cargando && <TablaCargando filas={3} columnas={4} />}
      {error?.status === 404 && <EstadoVacio titulo="Compra no encontrada" />}
      {error && error.status !== 404 && <EstadoError mensaje={error.message} onReintentar={recargar} />}
      {datos && (
        <>
          <Card>
            <CardContent className="pt-6">
              <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  ['Proveedor', datos.proveedor_nombre], ['Registrado por', datos.usuario_nombre],
                  ['Fecha', formatearFechaHora(datos.fecha)], ['Total', formatearSoles(datos.total)],
                ].map(([etiqueta, valor]) => (
                  <div key={etiqueta}><dt className="text-sm text-muted-foreground">{etiqueta}</dt><dd className="font-semibold">{valor}</dd></div>
                ))}
              </dl>
            </CardContent>
          </Card>
          <section aria-labelledby="detalle-lineas" className="mt-8">
            <h2 id="detalle-lineas" className="mb-4 font-display text-xl font-semibold">Productos recibidos</h2>
            <TablaInventario columnas={columnas} consulta={{ datos: { data: datos.items } }} vacio="La compra no tiene productos" />
          </section>
        </>
      )}
    </>
  );
}
