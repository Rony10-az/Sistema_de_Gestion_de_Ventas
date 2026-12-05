'use client';

import { useCallback, useState } from 'react';
import { Package, Pencil } from 'lucide-react';
import { toast } from 'sonner';
import { AjusteStock } from '@/components/inventario/AjusteStock';
import { EncabezadoInventario } from '@/components/inventario/EncabezadoInventario';
import { FormularioProducto } from '@/components/inventario/FormularioProducto';
import { Kardex } from '@/components/inventario/Kardex';
import { EstadoStock } from '@/components/inventario/StockProducto';
import { useConsulta } from '@/components/inventario/useConsulta';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmarDialogo } from '@/components/ui/confirmar-dialogo';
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

  const datos = producto ? [['SKU', producto.sku], ['Categoría', producto.categoria_nombre]] : [];
  if (producto?.marca) datos.push(['Marca', producto.marca]);
  if (producto?.codigo_fabricante) datos.push(['Código de fabricante', producto.codigo_fabricante]);
  if (producto?.gtin) datos.push(['GTIN (EAN o UPC)', producto.gtin]);
  if (producto && esAdmin) datos.push(['Precio de compra', formatearSoles(producto.precio_compra)]);
  if (producto && usuario.rol !== 'almacenero') datos.push(['Precio de venta', formatearSoles(producto.precio_venta)]);

  return (
    <>
      <EncabezadoInventario titulo={producto?.nombre ?? 'Detalle de producto'} icono={Package}
        volver={{ href: '/productos', texto: 'Volver a productos' }}>
        {producto && !editando && puedeGestionar && (
          <Button type="button" variant="outline" className="rounded-lg" onClick={() => setEditando(true)} disabled={cambiandoEstado}>
            <Pencil aria-hidden="true" /> Editar producto
          </Button>
        )}
      </EncabezadoInventario>
      {cargando && <TablaCargando filas={3} columnas={2} />}
      {error?.status === 404 && <EstadoVacio titulo="Producto no encontrado" />}
      {error && error.status !== 404 && <EstadoError mensaje={error.message} onReintentar={recargar} />}
      {producto && (editando
        ? <FormularioProducto producto={producto} editarPrecios={esAdmin} onGuardar={guardar} onCancelar={() => setEditando(false)} />
        : (
          <div className="grid gap-4 xl:grid-cols-[1fr_1.1fr]">
            <section className="rounded-2xl border border-border bg-muted p-5" aria-labelledby="titulo-existencias">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 id="titulo-existencias" className="font-display text-xl font-semibold">Existencias</h2>
                <EstadoStock producto={producto} />
              </div>
              <dl className="my-5 grid grid-cols-2 gap-2">
                {[
                  ['Stock actual', formatearNumero(producto.stock)], ['Stock mínimo', formatearNumero(producto.stock_minimo)],
                ].map(([etiqueta, valor]) => (
                  <div key={etiqueta} className="rounded-lg border border-border bg-background p-3">
                    <dt className="text-sm text-muted-foreground">{etiqueta}</dt>
                    <dd className="break-words font-display text-2xl font-semibold tabular-nums sm:text-3xl">{valor}</dd>
                  </div>
                ))}
              </dl>
              {esAdmin && <AjusteStock producto={producto} onAjustar={recargar} />}
            </section>
            <section className="space-y-5 rounded-2xl border border-border bg-card p-5" aria-labelledby="titulo-ficha">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 id="titulo-ficha" className="font-display text-xl font-semibold">Ficha del producto</h2>
                <Badge variant={producto.activo ? 'secondary' : 'outline'}>{producto.activo ? 'Activo' : 'Inactivo'}</Badge>
              </div>
              <dl className="grid grid-cols-2 gap-4">
                {datos.map(([etiqueta, valor]) => (
                  <div key={etiqueta} className="min-w-0"><dt className="text-sm text-muted-foreground">{etiqueta}</dt><dd className="break-words font-semibold tabular-nums">{valor}</dd></div>
                ))}
              </dl>
              {producto.imagen_url && <a href={producto.imagen_url} target="_blank" rel="noreferrer" className="inline-block text-sm text-accent-foreground underline">Ver foto del producto</a>}
              {puedeGestionar && (
                <div className="flex flex-wrap gap-2">
                  {producto.activo
                    ? <ConfirmarDialogo peligro titulo="¿Desactivar producto?"
                        descripcion="Se conservarán sus datos y los movimientos de inventario." textoConfirmar="Desactivar producto" onConfirmar={cambiarEstado}>
                        <Button variant="outline" className="rounded-lg text-rose-300" disabled={cambiandoEstado}>Desactivar</Button>
                      </ConfirmarDialogo>
                    : <Button variant="outline" className="rounded-lg" disabled={cambiandoEstado} onClick={cambiarEstado}>Reactivar</Button>}
                </div>
              )}
            </section>
          </div>
        ))}
      {producto && puedeGestionar && <Kardex productoId={producto.id} />}
    </>
  );
}
