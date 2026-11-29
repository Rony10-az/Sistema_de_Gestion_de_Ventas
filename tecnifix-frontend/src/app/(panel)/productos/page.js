'use client';

import { useCallback, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Package, Plus, TriangleAlert } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Buscador } from '@/components/ui/buscador';
import { Button } from '@/components/ui/button';
import { CampoInventario } from '@/components/inventario/CampoInventario';
import { EncabezadoInventario } from '@/components/inventario/EncabezadoInventario';
import { AlertaStock } from '@/components/inventario/StockProducto';
import { TablaInventario } from '@/components/inventario/TablaInventario';
import { cargarOpciones, useConsulta } from '@/components/inventario/useConsulta';
import { useAuth } from '@/hooks/useAuth';
import { formatearNumero, formatearSoles } from '@/lib/formato';
import { listarCategorias } from '@/services/categorias.service';
import { listarProductos } from '@/services/productos.service';

const consultarCategorias = () => cargarOpciones(listarCategorias);

export default function ProductosPage() {
  const { usuario } = useAuth();
  const [buscar, setBuscar] = useState('');
  const [categoria, setCategoria] = useState('');
  const [stockBajo, setStockBajo] = useState(false);
  const [pagina, setPagina] = useState(1);
  const categorias = useConsulta(consultarCategorias);
  const productos = useConsulta(useCallback(
    () => listarProductos({ buscar, categoria, stockBajo, pagina }),
    [buscar, categoria, stockBajo, pagina],
  ));

  const buscarProductos = useCallback((texto) => {
    setBuscar(texto);
    setPagina(1);
  }, []);

  const columnas = [
    { titulo: 'Producto', principal: true, mostrar: (p) => (
      <Link className="inline-flex items-center gap-2 font-semibold text-foreground hover:text-accent-foreground hover:underline" href={`/productos/${p.id}`}>
        {p.nombre} <ArrowUpRight className="size-3.5 shrink-0 text-accent-foreground" aria-hidden="true" />
      </Link>
    ) },
    { titulo: 'SKU', mostrar: (p) => <span className="font-mono text-xs text-muted-foreground">{p.sku}</span> },
    { titulo: 'Categoría', mostrar: (p) => p.categoria_nombre },
    { titulo: 'Stock', clase: 'md:text-right', mostrar: (p) => (
      <div className="flex flex-wrap items-center gap-2 md:justify-end">
        <span className="tabular-nums">{formatearNumero(p.stock)}</span>
        <AlertaStock producto={p} />
      </div>
    ) },
    { titulo: 'Estado', mostrar: (p) => <Badge variant={p.activo ? 'secondary' : 'outline'}>{p.activo ? 'Activo' : 'Inactivo'}</Badge> },
  ];
  if (usuario.rol !== 'almacenero') columnas.splice(3, 0, {
    titulo: 'Precio de venta', clase: 'whitespace-nowrap md:text-right tabular-nums', mostrar: (p) => formatearSoles(p.precio_venta),
  });

  return (
    <>
      <EncabezadoInventario titulo="Productos" icono={Package} descripcion="Consulta existencias y detecta qué repuestos necesitan reposición.">
        {usuario.rol !== 'vendedor' && <Button asChild className="rounded-lg normal-case tracking-normal">
          <Link href="/productos/nuevo"><Plus aria-hidden="true" /> Nuevo producto</Link>
        </Button>}
      </EncabezadoInventario>

      <section aria-label="Filtros de productos" className="mb-4 grid gap-4 rounded-xl border border-white/10 bg-[#171320] p-4">
        <div className="flex flex-wrap items-end gap-4">
          <div className="w-full sm:max-w-xs">
            <label htmlFor="buscar-producto" className="mb-2 block text-sm font-medium">Buscar</label>
            <Buscador id="buscar-producto" placeholder="Buscar por nombre o SKU" onBuscar={buscarProductos} />
          </div>
          <div className="w-full sm:w-60">
            <CampoInventario id="filtro-categoria" etiqueta="Categoría" value={categoria} disabled={categorias.cargando || Boolean(categorias.error)}
              onChange={(e) => { setCategoria(e.target.value); setPagina(1); }}>
              <option value="">{categorias.cargando ? 'Cargando categorías…' : 'Todas las categorías'}</option>
              {categorias.datos?.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </CampoInventario>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Disponibilidad">
          <Button variant={stockBajo ? 'outline' : 'secondary'} className="rounded-lg" size="sm"
            aria-pressed={!stockBajo} onClick={() => { setStockBajo(false); setPagina(1); }}>Todos</Button>
          <Button variant={stockBajo ? 'secondary' : 'outline'} className="rounded-lg" size="sm"
            aria-pressed={stockBajo} onClick={() => { setStockBajo(true); setPagina(1); }}>
            <TriangleAlert className="text-amber-200" aria-hidden="true" /> Stock bajo
          </Button>
          <span aria-live="polite" className="ml-auto text-sm text-muted-foreground">
            {productos.datos && `${formatearNumero(productos.datos.total)} en el listado`}
          </span>
        </div>
        {categorias.error && (
          <div className="flex flex-wrap items-center gap-2 text-sm" role="alert">
            No se pudo cargar el filtro de categorías.
            <Button variant="outline" size="sm" onClick={categorias.recargar}>Reintentar categorías</Button>
          </div>
        )}
      </section>

      <TablaInventario columnas={columnas} consulta={productos} onCambiarPagina={setPagina}
        vacio={stockBajo ? 'No hay productos con stock bajo' : 'No se encontraron productos'}
        descripcionVacio={buscar || categoria || stockBajo ? 'Puedes cambiar los filtros para ampliar la búsqueda.' : undefined} />
    </>
  );
}
