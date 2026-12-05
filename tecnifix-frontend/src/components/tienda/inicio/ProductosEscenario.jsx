'use client';

// Escenario fijo de productos sobre un video de fondo: a la izquierda el título y la
// lista, al centro el producto y a la derecha su ficha. Al bajar cambia de producto.
// En celular (o con menos movimiento) cada producto se muestra en su tarjeta.

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { ArrowRight, BadgeCheck, Plus } from 'lucide-react';
import { useCarrito } from '../../../context/CarritoContext';
import { useCatalogoTienda } from '../../../context/CatalogoTiendaContext';
import { formatearSoles } from '../../../lib/formato';
import { cn } from '../../../lib/utils';
import { DESTACADOS, GARANTIAS } from '../../../mocks/tienda.mock';
import { Estrellas } from '../Estrellas';
import { Palabras, VideoFondo } from '../movimiento/Efectos';
import { anim, useEscenario } from '../movimiento/escenario';
import { irA } from '../movimiento/Navegacion';
import { Revelar } from '../Revelar';

// El primer producto aparece cuando el título ya está encendido
const INICIO = 0.08;

// Los cuatro destacados del diseño, con el producto del catálogo (precio y stock reales).
function useDestacados() {
  const { productoDelDiseno } = useCatalogoTienda();
  return DESTACADOS.map((d) => ({ ...d, producto: productoDelDiseno(d.slug) })).filter((d) => d.producto);
}

function Ficha({ item, numero, total, className }) {
  const { agregar } = useCarrito();
  const { producto } = item;
  return (
    <article className={cn('th-caja th-esquinas th-reflector flex flex-col gap-3 p-6', className)}>
      <div className="flex items-center justify-between">
        <span className="th-chip-oro">{item.insignia}</span>
        <span className="font-mono text-xs text-muted-foreground">{numero} / {total}</span>
      </div>
      <h3 className="font-display text-[1.75rem] font-light leading-tight text-white">{producto.nombre}</h3>
      <Estrellas valor={producto.calificacion} resenas={producto.resenas} />
      <p className="text-sm text-[#c9cfdc]">{item.lema}</p>
      <dl className="divide-y divide-white/[0.07] border-y border-white/[0.07] text-sm">
        {item.datos.map(([k, v]) => (
          <div key={k} className="grid grid-cols-[7rem_1fr] gap-3 py-[min(0.55rem,1.1vh)]">
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="text-white/90">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="flex items-center justify-between gap-3 pt-1">
        <p className="font-display text-2xl text-white">{formatearSoles(producto.precio_venta)}</p>
        <div className="flex items-center gap-2">
          <Link href={`/catalogo/${producto.slug}`} className="th-boton th-boton-chico">
            Ver <ArrowRight className="th-flecha size-3.5" aria-hidden="true" />
          </Link>
          {producto.stock > 0 && (
            <button
              type="button"
              onClick={() => agregar(producto)}
              className="grid size-10 place-items-center rounded-full border border-white/15 text-white transition-all hover:rotate-90 hover:border-primary/60"
              aria-label={`Agregar ${producto.nombre} al carrito`}
            >
              <Plus className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

export function ProductosEscenario() {
  const [actual, setActual] = useState(-1);
  const LISTA = useDestacados();
  const { ref, fijo } = useEscenario((p) => {
    const i = p < INICIO ? -1 : Math.min(LISTA.length - 1, Math.floor(((p - INICIO) / (1 - INICIO)) * LISTA.length));
    setActual(i);
  });

  const saltar = (i) => {
    const el = ref.current;
    if (!el) return;
    if (!fijo) return;
    const largo = el.offsetHeight - window.innerHeight;
    const destino = el.getBoundingClientRect().top + window.scrollY + largo * (INICIO + ((i + 0.5) / LISTA.length) * (1 - INICIO));
    irA(destino);
  };

  return (
    <>
      <section ref={ref} id="destacados" data-seccion="Destacados" className="th-escenario" style={{ '--alto': '360vh' }}>
        <div className="th-fijo py-24">
          <div className="th-fondo" aria-hidden="true">
            <VideoFondo nombre="haces" />
          </div>

          <div className="th-ancho relative z-10 grid items-center gap-8 lg:grid-cols-[1fr_1.05fr_0.95fr]">
            <div className="flex flex-col gap-4">
              <p className="th-ceja">Lo que más resuelve</p>
              <h2 className="th-titulo !font-normal !text-[clamp(2.1rem,min(4.2vw,7.4vh),4.1rem)]">
                <Palabras desde={0} hasta={0.07} partes={[{ texto: 'Cuatro formas de' }, { texto: 'revivir', marca: true }, { texto: 'tu equipo.' }]} />
              </h2>
              <p className="th-texto max-w-[44ch] !text-[0.98rem]" {...anim('entra', 0.035)}>
                Pocos productos elegidos con cuidado, no un catálogo infinito. Los datos vienen del fabricante.
              </p>
              <div {...anim('entra', 0.05)}>
                <Link href="/catalogo" className="th-boton-borde th-boton-chico">
                  Todo el catálogo <ArrowRight className="th-flecha size-4" aria-hidden="true" />
                </Link>
              </div>
              {fijo && (
                <ul className="mt-[2vh] border-t border-white/[0.09]" {...anim('entra', 0.06)}>
                  {LISTA.map((item, i) => (
                    <li key={item.slug} className="border-b border-white/[0.09]">
                      <button
                        type="button"
                        onClick={() => saltar(i)}
                        className={cn('flex w-full items-center justify-between gap-3 py-[min(0.7rem,1.3vh)] text-left text-sm transition-colors', i === actual ? 'text-white' : 'text-white/45 hover:text-white/80')}
                      >
                        <span className="flex items-center gap-3">
                          <span className={cn('h-px bg-[#d9b46a] transition-all duration-500', i === actual ? 'w-6' : 'w-0')} aria-hidden="true" />
                          {item.producto.nombre}
                        </span>
                        <span className="shrink-0 font-mono text-[0.6rem] uppercase tracking-[0.16em] text-[#d9b46a]">{item.insignia}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {fijo && (
              <>
                <div className="relative mx-auto aspect-square w-full max-w-[min(28rem,56vh)]">
                  <span className="pedestal bottom-[-7%] !w-[105%]" aria-hidden="true" />
                  {LISTA.map((item, i) => (
                    <Link
                      key={item.slug}
                      href={`/catalogo/${item.producto.slug}`}
                      tabIndex={i === actual ? 0 : -1}
                      aria-hidden={i !== actual}
                      aria-label={item.producto.nombre}
                      className={cn(
                        'absolute inset-[6%] overflow-hidden rounded-[2rem] border border-white/10 bg-black shadow-[0_40px_90px_-25px_hsl(var(--brillo)/0.75)] transition-all duration-700 [transition-timing-function:cubic-bezier(0.2,0.8,0.2,1)]',
                        i === actual ? 'translate-x-0 rotate-0 scale-100 opacity-100' : 'pointer-events-none opacity-0',
                        i < actual && '-translate-x-[35%] -rotate-6 scale-75',
                        i > actual && 'translate-x-[35%] rotate-6 scale-75',
                      )}
                    >
                      <Image src={item.producto.imagenes[0]} alt="" fill sizes="30rem" className="object-cover" />
                    </Link>
                  ))}
                </div>
                <div className="relative min-h-[26rem]">
                  {actual >= 0 && LISTA[actual] && <Ficha key={actual} item={LISTA[actual]} numero={actual + 1} total={LISTA.length} className="th-cambio" />}
                </div>
              </>
            )}

            {!fijo && (
              <ul className="grid gap-5 sm:grid-cols-2 lg:col-span-3 lg:grid-cols-4">
                {LISTA.map((item, i) => (
                  <Revelar as="li" key={item.slug} retraso={i} className="th-expandir flex flex-col gap-3">
                    <span className="relative block aspect-square overflow-hidden rounded-3xl border border-white/10 bg-black">
                      <Image src={item.producto.imagenes[0]} alt="" fill sizes="(min-width: 640px) 45vw, 92vw" className="object-cover" />
                    </span>
                    <Ficha item={item} numero={i + 1} total={LISTA.length} className="flex-1" />
                  </Revelar>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      <div className="th-ancho relative z-10 pb-8">
        <Revelar as="ul" className="th-caja flex flex-wrap items-center justify-center gap-x-8 gap-y-3 !rounded-full px-6 py-4 text-sm text-[#c9cfdc]">
          {GARANTIAS.map((g) => (
            <li key={g} className="flex items-center gap-2">
              <BadgeCheck className="size-4 text-[#d9b46a]" aria-hidden="true" /> {g}
            </li>
          ))}
        </Revelar>
        <p className="mt-4 text-sm text-muted-foreground">¿No sabes cuál elegir? Usa el asistente de arriba o pregúntanos en tienda.</p>
      </div>
    </>
  );
}
