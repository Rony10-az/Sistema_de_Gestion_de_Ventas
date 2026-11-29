'use client';

// Columna izquierda de la caja: busca productos por nombre o SKU y los lista.
// Solo muestra productos activos y con stock. Al tocar uno, avisa con onAgregar(producto).
// `cantidades` es { [producto_id]: cantidad } de lo que ya está en el carrito.

import { useCallback, useEffect, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { Buscador } from '@/components/ui/buscador';
import { EstadoError, EstadoVacio, TablaCargando } from '@/components/ui/estados';
import { formatearNumero, formatearSoles } from '@/lib/formato';
import { listarProductos } from '@/services/productos.service';

const LIMITE = 50;

export function BuscadorProductos({ cantidades, onAgregar }) {
  const [buscar, setBuscar] = useState('');
  const [productos, setProductos] = useState([]);
  const [total, setTotal] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const peticion = useRef(0);

  const cargar = useCallback(async () => {
    const id = ++peticion.current;
    setCargando(true);
    setError(null);
    try {
      const resultado = await listarProductos({ buscar, limite: LIMITE });
      if (id !== peticion.current) return;
      setProductos(resultado.data.filter((p) => p.activo && p.stock > 0));
      setTotal(resultado.total);
    } catch (e) {
      if (id === peticion.current) setError(e);
    } finally {
      if (id === peticion.current) setCargando(false);
    }
  }, [buscar]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  return (
    <div className="flex flex-col gap-4">
      <Buscador
        id="buscar-producto"
        onBuscar={setBuscar}
        placeholder="Buscar por nombre o SKU…"
        className="sm:max-w-md"
      />

      {cargando && <TablaCargando columnas={3} />}

      {!cargando && error && <EstadoError mensaje={error.message} onReintentar={cargar} />}

      {!cargando && !error && productos.length === 0 && (
        <EstadoVacio
          titulo={buscar ? 'Sin resultados' : 'No hay productos disponibles'}
          descripcion={
            buscar
              ? 'No hay productos activos con stock que coincidan con la búsqueda.'
              : 'Solo se venden productos activos y con stock.'
          }
        />
      )}

      {!cargando && !error && productos.length > 0 && (
        <>
          <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {productos.map((p) => {
              const enCarrito = cantidades[p.id] ?? 0;
              const agotado = enCarrito >= p.stock;
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => onAgregar(p)}
                    disabled={agotado}
                    className="flex h-full w-full flex-col gap-2 rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-left transition-colors hover:border-primary/50 hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span className="flex items-start justify-between gap-2">
                      <span className="font-medium leading-snug">{p.nombre}</span>
                      <Plus className="mt-0.5 size-4 shrink-0 text-accent-foreground" aria-hidden="true" />
                    </span>
                    <span className="text-xs text-muted-foreground">{p.sku}</span>
                    <span className="mt-auto flex items-end justify-between gap-2">
                      <span className="font-display text-lg font-semibold tabular-nums">
                        {formatearSoles(p.precio_venta)}
                      </span>
                      <span className="text-right text-xs text-muted-foreground">
                        Stock: {formatearNumero(p.stock)}
                        {enCarrito > 0 && (
                          <span className="block text-accent-foreground">
                            {agotado ? 'Máximo en el carrito' : `En el carrito: ${formatearNumero(enCarrito)}`}
                          </span>
                        )}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          {total > LIMITE && (
            <p className="text-sm text-muted-foreground">
              Se muestran los primeros {LIMITE} resultados. Escribe el nombre o el SKU para afinar la búsqueda.
            </p>
          )}
        </>
      )}
    </div>
  );
}
