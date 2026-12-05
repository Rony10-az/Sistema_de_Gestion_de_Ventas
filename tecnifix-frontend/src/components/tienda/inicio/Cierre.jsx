'use client';

// Final de la portada: llamada a la acción con boletín, la cinta de marcas y el sello:
// las líneas se dibujan hasta una moneda de TecniFix y el lema se escribe solo.

import Link from 'next/link';
import { ArrowRight, MessageSquare } from 'lucide-react';
import { EscudoTecniFix } from '../../layout/EscudoTecniFix';
import { useCatalogoTienda } from '../../../context/CatalogoTiendaContext';
import { cn } from '../../../lib/utils';
import { Boletin } from '../Boletin';
import { TextoEscrito } from '../movimiento/Efectos';
import { useEnPantalla } from '../movimiento/escenario';
import { Revelar } from '../Revelar';

function Llamada() {
  return (
    <section className="th-rejilla relative overflow-hidden py-28">
      <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" aria-hidden="true">
        {[52, 40, 28].map((t, i) => (
          <span
            key={t}
            className="girar-lento absolute block rounded-full border border-dashed border-primary/30"
            style={{ width: `${t}rem`, height: `${t}rem`, left: `-${t / 2}rem`, top: `-${t / 2}rem`, animationDuration: `${60 + i * 25}s`, animationDirection: i % 2 ? 'reverse' : 'normal' }}
          />
        ))}
      </div>
      <div className="th-ancho relative flex flex-col items-center gap-6 text-center">
        <Revelar as="p" className="th-ceja">Último paso</Revelar>
        <Revelar as="h2" retraso={1} className="th-titulo th-titulo-xl max-w-[17ch]">
          ¿Listo para dejar tu equipo <span className="texto-marca">como nuevo?</span>
        </Revelar>
        <Revelar as="p" retraso={2} className="th-texto max-w-[50ch]">
          Reserva en línea, paga en tienda y llévate tu comprobante electrónico el mismo día.
        </Revelar>
        <Revelar retraso={3} className="flex flex-wrap justify-center gap-3">
          <Link href="/#asistente" className="th-boton">
            Encontrar mi repuesto <ArrowRight className="th-flecha size-4" aria-hidden="true" />
          </Link>
          <button type="button" onClick={() => window.dispatchEvent(new Event('tecnifix:abrir-chat'))} className="th-boton-borde">
            <MessageSquare className="size-4" aria-hidden="true" /> Hablar con la tienda
          </button>
        </Revelar>
        <Revelar retraso={4} className="mt-6 w-full max-w-xl">
          <div className="th-caja th-esquinas flex flex-col gap-3 p-7 text-left">
            <h3 className="font-display text-xl text-white">Un correo útil cada pocas semanas</h3>
            <p className="text-sm text-muted-foreground">Guías de mantenimiento y avisos de ofertas. Sin relleno.</p>
            <Boletin />
          </div>
        </Revelar>
      </div>
    </section>
  );
}

function CintaMarcas() {
  const { marcas } = useCatalogoTienda();
  return (
    <section aria-label="Marcas" className="overflow-hidden border-y border-white/[0.05] bg-black py-8">
      <div className="carril flex">
        <div className="cinta" style={{ animationDuration: '34s' }}>
          {[0, 1].map((copia) => (
            <ul key={copia} className="flex shrink-0 items-center gap-20 px-10" aria-hidden={copia === 1 || undefined}>
              {marcas.map((m, i) => (
                <li key={m} className={cn('whitespace-nowrap font-display text-3xl', i % 3 === 1 ? 'italic text-[#d9b46a]' : 'font-semibold uppercase tracking-wide text-white')}>
                  {m}
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </section>
  );
}

// Curvas que bajan desde las marcas y llegan a los lados de la moneda.
const LINEAS = [
  'M60 0V150Q60 230 140 230H480', 'M220 0V110Q220 190 300 190H480', 'M380 0V80Q380 150 450 150H492',
  'M1140 0V150Q1140 230 1060 230H720', 'M980 0V110Q980 190 900 190H720', 'M820 0V80Q820 150 750 150H708',
];

function Sello() {
  const [ref, visible] = useEnPantalla({ unaVez: true, margen: '0px 0px -30% 0px' });

  return (
    <section ref={ref} data-seccion="TecniFix" aria-label="TecniFix" className="relative overflow-hidden pb-24">
      <div className="relative mx-auto h-[26rem] max-w-[1200px]">
        <svg viewBox="0 0 1200 416" preserveAspectRatio="xMidYMin slice" className="absolute inset-0 size-full" fill="none" aria-hidden="true">
          {LINEAS.map((d, i) => (
            <path
              key={d}
              d={d}
              pathLength="1"
              stroke={i % 3 === 1 ? '#d9b46a' : '#b51ec0'}
              strokeOpacity="0.6"
              strokeDasharray="1"
              style={{ strokeDashoffset: visible ? 0 : 1, transition: `stroke-dashoffset 1.6s cubic-bezier(0.4,0,0.2,1) ${(i % 3) * 0.18}s` }}
            />
          ))}
        </svg>
        <div
          className={cn(
            'absolute left-1/2 top-[11.875rem] size-60 -translate-x-1/2 -translate-y-1/2 transition-all delay-700 duration-1000 [transition-timing-function:cubic-bezier(0.2,0.8,0.2,1)]',
            visible ? 'scale-100 rotate-0 opacity-100' : 'scale-50 -rotate-180 opacity-0',
          )}
        >
          <span className="absolute -inset-24 bg-[radial-gradient(closest-side,hsl(var(--primary)/0.3),transparent)]" aria-hidden="true" />
          <span className="relative block size-full rounded-full bg-[conic-gradient(from_40deg,#2a2530,#8a8394,#1b1720,#6d6577,#2a2530)] p-2 shadow-[0_30px_70px_-15px_rgb(0_0_0/0.9)]">
            <svg viewBox="0 0 200 200" className="size-full rounded-full bg-[#0c0a10]" aria-hidden="true">
              <defs>
                <path id="moneda-texto" d="M100,100 m-79,0 a79,79 0 1,1 158,0 a79,79 0 1,1 -158,0" />
              </defs>
              <circle cx="100" cy="100" r="66" fill="none" stroke="#d9b46a" strokeWidth="2" />
              <circle cx="100" cy="100" r="56" fill="none" stroke="#ffffff" strokeOpacity="0.14" strokeWidth="9" strokeDasharray="2 9.7" />
              <circle cx="100" cy="100" r="43" fill="#15111b" stroke="#b51ec0" strokeOpacity="0.7" />
            </svg>
            {/* El texto gira en su propia capa: así no se repinta toda la moneda */}
            <span className="girar-lento absolute inset-2 block" style={{ animationDuration: '30s' }} aria-hidden="true">
              <svg viewBox="0 0 200 200" className="size-full">
                <text fontFamily="ui-monospace, monospace" fontSize="11" fontWeight="700" letterSpacing="3.1" fill="#d9b46a">
                  <textPath href="#moneda-texto">STOCK REAL · GARANTÍA · COMPROBANTE · TECNIFIX ·</textPath>
                </text>
              </svg>
            </span>
            <span className="absolute inset-0 grid place-items-center">
              <EscudoTecniFix size={64} />
            </span>
          </span>
        </div>
      </div>

      <div className="th-ancho flex flex-col items-center gap-5 text-center">
        <TextoEscrito
          className="font-display text-[clamp(2.6rem,7vw,6rem)] font-bold uppercase leading-[0.98] tracking-tight text-white"
          lineas={[{ texto: 'Tu equipo,' }, { texto: 'en buenas manos.', marca: true }]}
        />
        <Revelar as="p" retraso={2} className="font-display text-lg text-[#d9b46a]">Repuestos y accesorios con respaldo.</Revelar>
        <Revelar as="p" retraso={3} className="th-texto max-w-[46ch] !text-base">
          Tu equipo merece stock real, un comprobante claro y alguien que responda después de la compra.
        </Revelar>
      </div>
    </section>
  );
}

export function Cierre() {
  return (
    <>
      <Llamada />
      <CintaMarcas />
      <Sello />
    </>
  );
}
