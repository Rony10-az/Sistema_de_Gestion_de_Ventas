'use client';

// Reseñas en escenario fijo: al bajar, las tarjetas pasan de lado con inclinación 3D.
// Cada tarjeta se detiene un momento al centro. En celular se muestran en columna.

import Image from 'next/image';
import { useRef, useState } from 'react';
import { useCatalogoTienda } from '../../../context/CatalogoTiendaContext';
import { cn } from '../../../lib/utils';
import { RESENAS, productoPorSlug } from '../../../mocks/tienda.mock';
import { Estrellas } from '../Estrellas';
import { Palabras } from '../movimiento/Efectos';
import { useEscenario } from '../movimiento/escenario';
import { Contador, Revelar } from '../Revelar';

const INICIO = 0.1;
const N = RESENAS.length;
const PROMEDIO = 4.8;

// Convierte el avance en posición de tarjeta, con pausa en cada una.
function posicion(p) {
  const x = Math.max(0, Math.min(1, (p - INICIO) / (0.96 - INICIO))) * (N - 1);
  const base = Math.floor(x);
  const t = Math.max(0, Math.min(1, (x - base - 0.28) / 0.44));
  return base + t * t * (3 - 2 * t);
}

function Tarjeta({ r }) {
  const { productoDelDiseno } = useCatalogoTienda();
  const producto = productoDelDiseno(r.slug) ?? productoPorSlug(r.slug);
  return (
    <figure className="th-caja th-esquinas grid h-full overflow-hidden sm:grid-cols-[0.9fr_1.1fr]">
      <span className="relative block min-h-40 border-white/[0.07] sm:border-r">
        <Image src={producto.imagenes[0]} alt={producto.nombre} fill sizes="(min-width: 1024px) 18rem, 92vw" className="object-cover" />
      </span>
      <div className="flex flex-col justify-center gap-4 p-6">
        <Estrellas valor={r.estrellas} />
        <blockquote className="border-l-2 border-[#d9b46a]/60 pl-4 font-display text-[clamp(1.05rem,2.4vh,1.35rem)] font-light leading-relaxed text-white">
          {r.texto}
        </blockquote>
        <figcaption>
          <span className="block text-sm font-semibold text-white">{r.autor}</span>
          <span className="block text-xs text-muted-foreground">Compra en tienda · {r.fecha}</span>
          <span className="mt-1 block text-xs text-accent-foreground">{r.producto}</span>
        </figcaption>
      </div>
    </figure>
  );
}

export function ResenasEscenario() {
  const tarjetas = useRef([]);
  const barra = useRef(null);
  const [actual, setActual] = useState(0);

  const { ref, fijo } = useEscenario((p) => {
    const pos = posicion(p);
    // Antes de INICIO la primera tarjeta entra desde la derecha.
    const entrada = Math.min(1, p / INICIO);
    tarjetas.current.forEach((el, i) => {
      if (!el) return;
      const d = i - pos;
      const lejos = Math.min(Math.abs(d), 2);
      el.style.transform = `translate3d(${d * 78 + (1 - entrada) * 60}%, 0, ${-lejos * 190}px) rotateY(${Math.max(-1, Math.min(1, d)) * -24}deg)`;
      el.style.opacity = String(Math.max(0, 1 - lejos * 0.62) * entrada);
      el.style.zIndex = String(10 - Math.round(lejos * 3));
    });
    if (barra.current) barra.current.style.transform = `scaleX(${(pos + 1) / N})`;
    setActual(Math.round(pos));
  });

  return (
    <section ref={ref} id="opiniones" data-seccion="Opiniones" className="th-escenario scroll-mt-16" style={{ '--alto': '380vh' }}>
      <div className="th-fijo py-24">
        <div className="th-fondo bg-[radial-gradient(60%_60%_at_68%_50%,hsl(var(--primary)/0.2),transparent)]" aria-hidden="true" />
        <div className="th-ancho relative z-10 grid items-center gap-10 lg:grid-cols-[0.72fr_1.28fr]">
          <div className="relative z-20 flex flex-col gap-5">
            <p className="th-ceja">Opiniones</p>
            <h2 className="th-titulo !font-normal !text-[clamp(2.1rem,min(3.8vw,7vh),3.6rem)]">
              <Palabras desde={0} hasta={0.09} partes={[{ texto: 'Lo que dicen quienes', salto: true }, { texto: 'compran.', marca: true }]} />
            </h2>
            <p className="th-texto max-w-[40ch] !text-[0.98rem]">Lo que cuentan después de pasar por el mostrador.</p>
            <div className="flex items-center gap-4">
              <Contador valor={PROMEDIO} decimales={1} className="font-display text-6xl font-light leading-none text-white" />
              <div>
                <Estrellas valor={PROMEDIO} tamano="size-4" />
                <p className="mt-1 text-xs text-muted-foreground">de 126 reseñas</p>
              </div>
            </div>
            {fijo && (
              <div className="mt-2 flex items-center gap-4 font-mono text-[0.65rem] uppercase tracking-[0.2em] text-muted-foreground">
                <span>
                  Reseña <strong className="text-white">{actual + 1}</strong> de {N}
                </span>
                <span className="h-px w-32 overflow-hidden bg-white/10" aria-hidden="true">
                  <span ref={barra} className="block h-full origin-left bg-gradient-to-r from-[#d62fd0] to-[#d9b46a]" style={{ transform: `scaleX(${1 / N})` }} />
                </span>
              </div>
            )}
          </div>

          {fijo ? (
            <ul className="th-carrete relative h-[min(24rem,56vh)]">
              {RESENAS.map((r, i) => (
                <li
                  key={r.autor}
                  ref={(el) => {
                    tarjetas.current[i] = el;
                  }}
                  className={cn('absolute inset-y-0 left-[6%] w-[min(36rem,84%)]', i !== actual && 'pointer-events-none')}
                >
                  <Tarjeta r={r} />
                </li>
              ))}
            </ul>
          ) : (
            <ul className="grid gap-5 md:grid-cols-2 lg:col-span-2">
              {RESENAS.map((r, i) => (
                <Revelar as="li" key={r.autor} retraso={i % 2}>
                  <Tarjeta r={r} />
                </Revelar>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
