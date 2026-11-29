'use client';

import { useCallback, useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { AjusteStock } from '@/components/inventario/AjusteStock';
import { FormularioProducto } from '@/components/inventario/FormularioProducto';
import { Kardex } from '@/components/inventario/Kardex';
import { useConsulta } from '@/components/inventario/useConsulta';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ConfirmarDialogo } from '@/components/ui/confirmar-dialogo';
import { EncabezadoPagina } from '@/components/ui/encabezado-pagina';
import { EstadoError, EstadoVacio, TablaCargando } from '@/components/ui/estados';
import { useAuth } from '@/hooks/useAuth';
import { formatearNumero, formatearSoles } from '@/lib/formato';
import { actualizarProducto, eliminarProducto, obtenerProducto } from '@/services/productos.service';

export default function ProductoDetallePage({ params }) {
  const id = params.id;
  const { usuario } = useAuth();
  const [editando, setEditando] = useState(false);
  const [cambiandoEstado, setCambiandoEstado] = useState(false);
  const { datos: producto, cargando, error, recargar } = useConsulta(useCallback(() => obtenerProducto(id), [id]));
  const esAdmin = usuario.rol === 'admin';
  const puedeGestionar = usuario.rol !== 'vendedor';

  async function guardar(datos) {
    await actualizarProducto(id, datos);
    toast.success('Producto actualizado');
    setEditando(false);
    recargar();
  }

  async function cambiarEstado() {
    setCambiandoEstado(true);
    try {
      if (producto.activo) {
        await eliminarProducto(id);
        toast.success('Producto desactivado');
      } else {
        const { sku, nombre, categoria_id, stock_minimo } = producto;
        await actualizarProducto(id, { sku, nombre, categoria_id, stock_minimo, activo: true });
        toast.success('Producto reactivado');
      }
      recargar();
    } catch (fallo) {
      toast.error(fallo.message);
    } finally {
      setCambiandoEstado(false);
    }
  }

  const datos = producto ? [
    ['SKU', producto.sku], ['Categoría', producto.categoria_nombre],
    ['Stock actual', formatearNumero(producto.stock)], ['Stock mínimo', formatearNumero(producto.stock_minimo)],
  ] : [];
  if (producto && esAdmin) datos.push(['Precio de compra', formatearSoles(producto.precio_compra)]);
  if (producto && usuario.rol !== 'almacenero') datos.push(['Precio de venta', formatearSoles(producto.precio_venta)]);

  return (
    <>
      <EncabezadoPagina titulo={producto?.nombre ?? 'Detalle de producto'}>
        <Button variant="outline" asChild><Link href="/productos">Volver a productos</Link></Button>
        {producto && !editando && puedeGestionar && (
          <Button type="button" onClick={() => setEditando(true)} disabled={cambiandoEstado}>Editar producto</Button>
        )}
      </EncabezadoPagina>
      {cargando && <TablaCargando filas={3} columnas={2} />}
      {error?.status === 404 && <EstadoVacio titulo="Producto no encontrado" />}
      {error && error.status !== 404 && <EstadoError mensaje={error.message} onReintentar={recargar} />}
      {producto && (editando
        ? <FormularioProducto producto={producto} editarPrecios={esAdmin} onGuardar={guardar} onCancelar={() => setEditando(false)} />
        : (
          <Card>
            <CardContent className="space-y-5 pt-6">
              <div className="flex flex-wrap gap-2">
                <Badge variant={producto.activo ? 'secondary' : 'outline'}>{producto.activo ? 'Activo' : 'Inactivo'}</Badge>
                {producto.activo && producto.stock <= producto.stock_minimo && <Badge variant="destructive">Stock bajo</Badge>}
              </div>
              <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {datos.map(([etiqueta, valor]) => (
                  <div key={etiqueta}><dt className="text-sm text-muted-foreground">{etiqueta}</dt><dd className="font-semibold">{valor}</dd></div>
                ))}
              </dl>
              {puedeGestionar && (
                <div className="flex flex-wrap gap-2">
                  {esAdmin && <AjusteStock producto={producto} onAjustar={recargar} />}
                  {producto.activo
                    ? <ConfirmarDialogo peligro titulo="¿Desactivar producto?"
                        descripcion="Se conservarán sus datos y los movimientos de inventario." textoConfirmar="Desactivar producto" onConfirmar={cambiarEstado}>
                        <Button variant="destructive" disabled={cambiandoEstado}>Desactivar</Button>
                      </ConfirmarDialogo>
                    : <Button variant="outline" disabled={cambiandoEstado} onClick={cambiarEstado}>Reactivar</Button>}
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      {producto && puedeGestionar && <Kardex productoId={producto.id} />}
    </>
  );
}
