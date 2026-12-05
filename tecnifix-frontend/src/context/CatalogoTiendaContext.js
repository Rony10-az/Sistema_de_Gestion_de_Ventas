'use client';

import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { DEMO_TIENDA, listarCategoriasTienda, listarProductosTienda } from '../services/tienda.service';

import { CATEGORIAS, MARCAS, PRODUCTOS } from '../mocks/tienda.mock';

const CatalogoTiendaContext = createContext(null);

// El diseño nombra productos y categorías por su "slug". Con la API se buscan en el
// inventario real: el producto por su SKU y la categoría por su nombre.
const SKU_DEL_DISENO = new Map(PRODUCTOS.map((producto) => [producto.slug, producto.sku]));
const NOMBRE_DEL_DISENO = new Map(CATEGORIAS.map((categoria) => [categoria.slug, categoria.nombre]));
const VACIO = { productos: [], categorias: [], estado: 'cargando' };
const DEMO = { productos: PRODUCTOS, categorias: CATEGORIAS, estado: 'listo' };

export function CatalogoTiendaProvider({ children }) {
  const [datos, setDatos] = useState(DEMO_TIENDA ? DEMO : VACIO);
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    if (DEMO_TIENDA) return;
    let activo = true;
    Promise.all([listarProductosTienda(), listarCategoriasTienda()])
      .then(([productos, categorias]) => {
        if (activo) setDatos({ productos, categorias, estado: 'listo' });
      })
      .catch(() => {
        if (activo) setDatos({ ...VACIO, estado: 'error' });
      });
    return () => { activo = false; };
  }, [intento]);

  const valor = useMemo(() => {
    const productoPorSlug = (slug) => datos.productos.find((producto) => producto.slug === slug);
    const categoriaDelDiseno = (slug) => (DEMO_TIENDA
      ? datos.categorias.find((categoria) => categoria.slug === slug)
      : datos.categorias.find((categoria) => categoria.nombre === NOMBRE_DEL_DISENO.get(slug)));
    const marcas = DEMO_TIENDA ? [] : [...new Set(datos.productos.map((producto) => producto.marca))]
      .filter((marca) => marca && marca !== 'TecniFix' && !marca.startsWith('Genérica'));
    return {
      ...datos,
      demo: DEMO_TIENDA,
      categoriaPorSlug: (slug) => datos.categorias.find((categoria) => categoria.slug === slug),
      productoPorSlug,
      categoriaPorId: (id) => datos.categorias.find((categoria) => categoria.id === id),
      productoDelDiseno: (slug) => (DEMO_TIENDA
        ? productoPorSlug(slug)
        : datos.productos.find((producto) => producto.sku === SKU_DEL_DISENO.get(slug))),
      categoriaDelDiseno,
      hrefCategoria: (slug) => {
        const categoria = categoriaDelDiseno(slug);
        return categoria ? `/catalogo?categoria=${categoria.slug}` : '/catalogo';
      },
      marcas: marcas.length ? marcas : MARCAS,
      reintentar() {
        setDatos(VACIO);
        setIntento((n) => n + 1);
      },
    };
  }, [datos]);

  return <CatalogoTiendaContext.Provider value={valor}>{children}</CatalogoTiendaContext.Provider>;
}

export function useCatalogoTienda() {
  return useContext(CatalogoTiendaContext);
}
