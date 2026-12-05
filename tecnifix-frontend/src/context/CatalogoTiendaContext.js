'use client';

import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { DEMO_TIENDA, listarCategoriasTienda, listarProductosTienda } from '../services/tienda.service';

import { CATEGORIAS, PRODUCTOS } from '../mocks/tienda.mock';

const CatalogoTiendaContext = createContext(null);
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

  const valor = useMemo(() => ({
    ...datos,
    demo: DEMO_TIENDA,
    categoriaPorSlug: (slug) => datos.categorias.find((categoria) => categoria.slug === slug),
    productoPorSlug: (slug) => datos.productos.find((producto) => producto.slug === slug),
    categoriaPorId: (id) => datos.categorias.find((categoria) => categoria.id === id),
    reintentar() {
      setDatos(VACIO);
      setIntento((n) => n + 1);
    },
  }), [datos]);

  return <CatalogoTiendaContext.Provider value={valor}>{children}</CatalogoTiendaContext.Provider>;
}

export function useCatalogoTienda() {
  return useContext(CatalogoTiendaContext);
}
