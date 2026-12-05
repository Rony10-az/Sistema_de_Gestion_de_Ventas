'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { useCatalogoTienda } from './CatalogoTiendaContext';
import { DEMO_TIENDA } from '../services/tienda.service';

const CLAVE = DEMO_TIENDA ? 'tecnifix-carrito' : 'tecnifix-carrito-api';
const MAX_PRODUCTOS = 20;
const CarritoContext = createContext(null);

export function limiteProducto(producto) {
  return Math.min(producto.stock, 100);
}

function leerGuardado() {
  try {
    const datos = JSON.parse(localStorage.getItem(CLAVE) || '[]');
    return Array.isArray(datos)
      ? datos.filter((linea) => Number.isInteger(linea?.id) && Number.isInteger(linea.cantidad) && linea.cantidad > 0)
      : [];
  } catch {
    return [];
  }
}

export function CarritoProvider({ children }) {
  const { productos, estado } = useCatalogoTienda();
  const [lineas, setLineas] = useState(null);
  const [abierto, setAbierto] = useState(false);
  const porId = useMemo(() => new Map(productos.map((producto) => [producto.id, producto])), [productos]);

  useEffect(() => setLineas(leerGuardado()), []);

  const items = useMemo(() => (lineas ?? []).flatMap(({ id, cantidad }) => {
    const producto = porId.get(id);
    return producto?.stock > 0 ? [{ id, producto, cantidad: Math.min(cantidad, limiteProducto(producto)) }] : [];
  }), [lineas, porId]);

  useEffect(() => {
    if (lineas === null || estado !== 'listo') return;
    try {
      localStorage.setItem(CLAVE, JSON.stringify(items.map(({ id, cantidad }) => ({ id, cantidad }))));
    } catch {
      // Si el navegador bloquea el almacenamiento, el carrito sigue funcionando en memoria.
    }
  }, [estado, items, lineas]);

  const agregar = useCallback((producto, cantidad = 1) => {
    const actual = porId.get(producto.id);
    const existente = items.find((item) => item.id === producto.id);
    if (!actual?.stock || producto.stock <= 0) {
      toast.error('No hay existencias disponibles para agregar este producto.');
      return;
    }
    if (!existente && items.length >= MAX_PRODUCTOS) {
      toast.error('Puedes incluir hasta 20 productos distintos por reserva.');
      return;
    }

    const limite = Math.min(limiteProducto(actual), limiteProducto(producto));
    if (existente?.cantidad >= limite) {
      toast.warning(`Puedes reservar hasta ${limite} unidades de este producto.`);
    } else {
      setLineas((previas) => {
        const vigentes = (previas ?? []).filter(({ id }) => porId.get(id)?.stock > 0);
        const linea = vigentes.find(({ id }) => id === producto.id);
        if (linea) {
          return vigentes.map((item) => item.id === producto.id
            ? { ...item, cantidad: Math.min(limite, item.cantidad + cantidad) }
            : item);
        }
        return vigentes.length < MAX_PRODUCTOS
          ? [...vigentes, { id: producto.id, cantidad: Math.min(cantidad, limite) }]
          : vigentes;
      });
      toast.success('Agregado al carrito', { description: producto.nombre });
    }
    setAbierto(true);
  }, [items, porId]);

  const cambiarCantidad = useCallback((id, cantidad) => {
    const producto = porId.get(id);
    if (!producto) return;
    setLineas((actual) => cantidad <= 0
      ? actual.filter((linea) => linea.id !== id)
      : actual.map((linea) => linea.id === id ? { ...linea, cantidad: Math.min(cantidad, limiteProducto(producto)) } : linea));
  }, [porId]);

  const quitar = useCallback((id) => setLineas((actual) => actual.filter((linea) => linea.id !== id)), []);
  const vaciar = useCallback(() => setLineas([]), []);
  const valor = useMemo(() => ({
    items, abierto, setAbierto, agregar, cambiarCantidad, quitar, vaciar,
    total: items.reduce((suma, { producto, cantidad }) => suma + producto.precio_venta * cantidad, 0),
    unidades: items.reduce((suma, { cantidad }) => suma + cantidad, 0),
  }), [items, abierto, agregar, cambiarCantidad, quitar, vaciar]);

  return <CarritoContext.Provider value={valor}>{children}</CarritoContext.Provider>;
}

export function useCarrito() {
  return useContext(CarritoContext);
}
