'use client';

// Decide qué bóveda mostrar en la portada: la escena 3D (computadora con gráficos
// activos) o la versión dibujada, para celular, "menos movimiento" o sin gráficos.
// La librería 3D solo se descarga cuando se va a usar.

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useCatalogoTienda } from '../../../context/CatalogoTiendaContext';
import { formatearSoles } from '../../../lib/formato';

// Tres pedestales; en cada uno los productos se van turnando.
const PUESTOS = [
  ['Periférico', ['mouse-gamer-ultraligero', 'teclado-mecanico-rgb', 'camara-web-full-hd']],
  ['Audio y energía', ['audifonos-bluetooth-anc', 'cargador-gan-65w', 'audifonos-tws']],
  ['Almacenamiento', ['ssd-portatil-1tb', 'memoria-ram-ddr4-16gb', 'ssd-nvme-1tb']],
];

function hayGraficos() {
  try {
    return Boolean(document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true }));
  } catch {
    return false;
  }
}

function Escena({ alFallar, puestos }) {
  const caja = useRef(null);
  const rotulos = useRef([]);
  const [lista, setLista] = useState(false);
  const [actual, setActual] = useState([0, 0, 0]);

  useEffect(() => {
    let destruir = null;
    let activa = true;
    const canvas = document.createElement('canvas');
    canvas.className = 'absolute inset-0 size-full';
    canvas.setAttribute('aria-hidden', 'true');
    caja.current.prepend(canvas);

    import('./escena')
      .then(({ crearEscena }) => {
        if (!activa) return;
        destruir = crearEscena(canvas, {
          ranuras: puestos.map((p) => p.productos.map(({ imagenes: [src] }) => ({
            imagen: src.startsWith('https://images.unsplash.com/') ? `${src}?auto=format&fit=crop&w=640&h=640&q=80` : src,
          }))),
          alListo: () => setLista(true),
          alCambiar: (puesto, indice) => setActual((a) => a.map((v, i) => (i === puesto ? indice : v))),
          alCuadro: (opacidad, puntos) => {
            puntos.forEach(([x, y], i) => {
              const el = rotulos.current[i];
              if (!el) return;
              el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`;
              el.style.opacity = opacidad;
              el.style.visibility = opacidad ? 'visible' : 'hidden';
            });
          },
          alFallar,
        });
      })
      .catch(alFallar);

    return () => {
      activa = false;
      destruir?.();
      canvas.remove();
    };
  }, [alFallar, puestos]);

  return (
    <div ref={caja} className="absolute inset-0 overflow-hidden">
      {/* El aviso de carga se quita del todo al estar lista (si no, su animación sigue gastando) */}
      {!lista && (
        <p className="absolute left-[74%] top-1/2 flex -translate-x-1/2 flex-col items-center gap-3 whitespace-nowrap font-mono text-[0.65rem] uppercase tracking-[0.3em] text-muted-foreground" aria-hidden="true">
          Bóveda inicializándose
          <span className="th-carga h-px w-36" />
        </p>
      )}
      {/* Sombra a la izquierda para que el texto se lea sobre la sala; bordes fundidos */}
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,#030305_0%,rgb(3_3_5/0.92)_28%,rgb(3_3_5/0.45)_43%,transparent_56%)]" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#030305] to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[#030305] to-transparent" />

      {puestos.map((puesto, i) => {
        const producto = puesto.productos[actual[i]] ?? puesto.productos[0];
        return (
          <Link
            key={puesto.productos[0].id}
            ref={(el) => {
              rotulos.current[i] = el;
            }}
            href={`/catalogo/${producto.slug}`}
            className="invisible absolute left-0 top-0 z-10 flex w-48 flex-col items-center gap-1 text-center"
          >
            <span className="h-4 w-px bg-gradient-to-b from-transparent to-primary" aria-hidden="true" />
            <span className="font-mono text-[0.6rem] font-bold uppercase tracking-[0.22em] text-[#f08cf0]">{puesto.rubro}</span>
            <span key={producto.slug} className="th-cascada line-clamp-1 font-display text-sm text-white">
              {producto.nombre} · {formatearSoles(producto.precio_venta)}
            </span>
          </Link>
        );
      })}
    </div>
  );
}

export function BovedaHero({ simple }) {
  const { productos, productoDelDiseno } = useCatalogoTienda();
  const puestos = useMemo(() => {
    const delDiseno = PUESTOS.map(([rubro, slugs]) => ({ rubro, productos: slugs.map(productoDelDiseno).filter(Boolean) }));
    if (delDiseno.every((puesto) => puesto.productos.length)) return delDiseno;
    const disponibles = productos.filter((producto) => producto.stock > 0).slice(0, 9);
    return PUESTOS.map((_, puesto) => ({
      rubro: 'Catálogo',
      productos: disponibles.filter((_, indice) => indice % PUESTOS.length === puesto),
    }));
  }, [productos, productoDelDiseno]);
  const [modo, setModo] = useState('revisando'); // 'revisando' | '3d' | 'simple'
  const fallar = useRef(() => setModo('simple')).current;

  useEffect(() => {
    const apta = window.matchMedia('(min-width: 1024px) and (prefers-reduced-motion: no-preference)').matches;
    setModo(apta && hayGraficos() ? '3d' : 'simple');
  }, []);

  return modo === '3d' && puestos.every((puesto) => puesto.productos.length)
    ? <Escena alFallar={fallar} puestos={puestos} />
    : simple;
}
