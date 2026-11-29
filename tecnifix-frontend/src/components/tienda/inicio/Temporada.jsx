'use client';

// Banner de la campaña navideña con cuenta regresiva, adornos y nieve (todo dibujado
// con CSS, sin imágenes). La nieve solo se mueve mientras la sección está en pantalla.

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { useCuentaRegresiva } from '../cabecera/cuenta';
import { useEnPantalla } from '../movimiento/escenario';
import { Revelar } from '../Revelar';

const dos = (n) => String(n).padStart(2, '0');

const ESFERAS = [
  { x: '4%', largo: 90, talla: 92, color: ['#bff08a', '#2f7a22'], ritmo: 6.5 },
  { x: '12%', largo: 190, talla: 74, color: ['#ffe6a3', '#9a6a14'], ritmo: 7.8 },
  { x: '20%', largo: 70, talla: 48, color: ['#a8c8ff', '#1f3f8c'], ritmo: 5.6 },
  { x: '78%', largo: 80, talla: 54, color: ['#f7a3ef', '#8e1f9c'], ritmo: 6.1 },
  { x: '85%', largo: 175, talla: 88, color: ['#ffe6a3', '#8a5c10'], ritmo: 7.2 },
  { x: '94%', largo: 60, talla: 66, color: ['#9df0d4', '#126a52'], ritmo: 8.4 },
];

// Posiciones fijas (nada de azar al pintar: servidor y navegador deben coincidir)
const COPOS = Array.from({ length: 34 }, (_, i) => ({
  x: (i * 29.7) % 100, talla: 2 + (i % 4), dura: 7 + (i % 7) * 1.3, espera: -((i * 1.7) % 12), vaiven: ((i % 5) - 2) * 18,
}));

export function Temporada() {
  const cuenta = useCuentaRegresiva();
  const [ref, visible] = useEnPantalla();

  return (
    <section
      ref={ref}
      id="temporada"
      data-seccion="Temporada"
      style={{ '--estimado': '470px' }} className="th-cerca relative isolate flex min-h-[34rem] items-center justify-center overflow-hidden bg-[radial-gradient(60%_70%_at_50%_40%,#4a2c0c,#14210f_55%,#050805)] px-4 py-24 text-center"
    >
      <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
        {/* Ramas superiores */}
        <div className="absolute inset-x-0 top-0 h-28 bg-[repeating-conic-gradient(from_0deg_at_50%_-40%,rgb(38_94_40/0.85)_0deg_1.2deg,transparent_1.2deg_2.6deg)] [mask-image:linear-gradient(#000_35%,transparent)]" />
        {ESFERAS.map((e) => (
          <span key={e.x} className="th-pendulo absolute top-0 hidden origin-top flex-col items-center sm:flex" style={{ left: e.x, animation: visible ? `th-pendulo ${e.ritmo}s ease-in-out infinite` : 'none' }}>
            <span className="w-px bg-gradient-to-b from-[#d9b46a]/20 to-[#d9b46a]" style={{ height: e.largo }} />
            <span className="h-2.5 w-4 rounded-sm bg-gradient-to-b from-[#f3dfae] to-[#8a6a24]" />
            <span
              className="rounded-full shadow-[0_18px_40px_-10px_rgb(0_0_0/0.7)]"
              style={{ width: e.talla, height: e.talla, background: `radial-gradient(circle at 32% 28%, #fff 0 4%, ${e.color[0]} 14%, ${e.color[1]} 70%, #0b0b0b)` }}
            />
          </span>
        ))}
        {visible &&
          COPOS.map((c) => (
            <span
              key={`${c.x}-${c.talla}`}
              className="th-nieve absolute -top-3 rounded-full bg-white/70"
              style={{ left: `${c.x}%`, width: c.talla, height: c.talla, '--vaiven': `${c.vaiven}px`, animation: `th-nieve ${c.dura}s linear ${c.espera}s infinite` }}
            />
          ))}
        <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#030305] to-transparent" />
      </div>

      <Revelar className="flex max-w-3xl flex-col items-center gap-6">
        <h2 className="th-titulo th-titulo-xl">
          Cuenta regresiva
          <br />
          para {cuenta?.nombre ?? 'Navidad'}
        </h2>
        <p className="max-w-[46ch] text-lg leading-relaxed text-white/85">
          Ofertas de temporada en el catálogo y consejos para cuidar los equipos que regales.
        </p>
        <div role="timer" aria-live="off" className="flex min-h-[6rem] justify-center gap-3 sm:gap-5">
          {cuenta &&
            [
              ['dias', cuenta.dias, cuenta.dias === 1 ? 'día' : 'días'],
              ['horas', cuenta.horas, 'horas'],
              ['minutos', cuenta.minutos, 'minutos'],
              ['segundos', cuenta.segundos, 'segundos'],
            ].map(([clave, valor, unidad]) => (
              <p key={clave} className="th-caja w-[4.8rem] !rounded-2xl py-3 sm:w-28">
                <span className="block font-display text-[clamp(2rem,4.4vw,3.4rem)] font-light tabular-nums leading-none text-[#ffe9ae]">{dos(valor)}</span>
                <span className="mt-1.5 block font-mono text-[0.58rem] uppercase tracking-[0.18em] text-white/70">{unidad}</span>
              </p>
            ))}
        </div>
        <Link href="/catalogo" className="th-boton">
          Ver las ofertas <ArrowRight className="th-flecha size-4" aria-hidden="true" />
        </Link>
      </Revelar>
    </section>
  );
}
