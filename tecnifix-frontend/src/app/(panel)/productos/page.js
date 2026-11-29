'use client';

import { useCallback, useState } from 'react';
import Link from 'next/link';
import { Plus, TriangleAlert } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Buscador } from '@/components/ui/buscador';
import { Button } from '@/components/ui/button';
import { EncabezadoPagina } from '@/components/ui/encabezado-pagina';
import { CampoInventario } from '@/components/inventario/CampoInventario';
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
    { titulo: 'SKU', clase: 'whitespace-nowrap font-mono', mostrar: (p) => p.sku },
    { titulo: 'Producto', mostrar: (p) => <Link className="font-semibold hover:underline" href={`/productos/${p.id}`}>{p.nombre}</Link> },
    { titulo: 'Categoría', mostrar: (p) => p.categoria_nombre },
    { titulo: 'Stock', mostrar: (p) => (
      <div className="flex flex-wrap items-center gap-2">
        <span className="tabular-nums">{formatearNumero(p.stock)}</span>
        {p.activo && p.stock <= p.stock_minimo && (
          <Badge variant="destructive" className="whitespace-nowrap">
            <TriangleAlert className="mr-1 size-3" aria-hidden="true" /> Stock bajo
          </Badge>
        )}
      </div>
    ) },
    { titulo: 'Estado', mostrar: (p) => <Badge variant={p.activo ? 'secondary' : 'outline'}>{p.activo ? 'Activo' : 'Inactivo'}</Badge> },
  ];
  if (usuario.rol !== 'almacenero') columnas.splice(3, 0, {
    titulo: 'Precio de venta', clase: 'whitespace-nowrap', mostrar: (p) => formatearSoles(p.precio_venta),
  });

  return (
    <>
      <EncabezadoPagina titulo="Productos" descripcion="Consulta el catálogo, las existencias y los productos que necesitan reposición.">
        {usuario.rol !== 'vendedor' && <Button asChild><Link href="/productos/nuevo"><Plus className="size-4" aria-hidden="true" />Nuevo producto</Link></Button>}
      </EncabezadoPagina>
      <div className="mb-5 flex flex-wrap items-end gap-4">
        <Buscador placeholder="Buscar por nombre o SKU" onBuscar={buscarProductos} />
        <div className="w-full sm:w-60">
          <CampoInventario id="filtro-categoria" etiqueta="Categoría" value={categoria} disabled={categorias.cargando || Boolean(categorias.error)}
            onChange={(e) => { setCategoria(e.target.value); setPagina(1); }}>
            <option value="">{categorias.cargando ? 'Cargando categorías…' : 'Todas las categorías'}</option>
            {categorias.datos?.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
          </CampoInventario>
        </div>
        <label className="flex h-10 items-center gap-2 text-sm">
          <input type="checkbox" className="size-4 accent-primary" checked={stockBajo}
            onChange={(e) => { setStockBajo(e.target.checked); setPagina(1); }} />
          Solo stock bajo
        </label>
      </div>
      {categorias.error && (
        <div className="mb-4 flex flex-wrap items-center gap-2 text-sm" role="alert">
          No se pudo cargar el filtro de categorías.
          <Button variant="outline" size="sm" onClick={categorias.recargar}>Reintentar categorías</Button>
        </div>
      )}
      <TablaInventario columnas={columnas} consulta={productos} onCambiarPagina={setPagina}
        vacio={stockBajo ? 'No hay productos con stock bajo' : 'No se encontraron productos'}
        descripcionVacio={buscar || categoria || stockBajo ? 'Puedes cambiar los filtros para ampliar la búsqueda.' : undefined} />
    </>
  );
}
