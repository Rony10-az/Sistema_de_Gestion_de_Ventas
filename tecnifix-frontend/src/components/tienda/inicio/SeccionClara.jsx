'use client';

// Tramo claro de la portada (el fondo pasa de negro a blanco y regresa): tres guías que
// se abren en una ventana y las preguntas frecuentes numeradas.

import Image from 'next/image';
import { useState } from 'react';
import { ArrowRight, BookOpen, MessageSquare, Plus } from 'lucide-react';
import { GUIAS, PREGUNTAS } from '../../../mocks/tienda.mock';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '../../ui/dialog';
import { Revelar } from '../Revelar';

export function SeccionClara() {
  const [guia, setGuia] = useState(null);

  return (
    <div style={{ '--estimado': '1300px' }} className="th-cerca th-claro">
      <section id="guias" data-seccion="Guías" className="th-ancho scroll-mt-24">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-col gap-5">
            <Revelar as="p" className="th-ceja">Guías</Revelar>
            <Revelar as="h2" retraso={1} className="th-titulo">
              Entiende, <span className="texto-marca">antes de comprar.</span>
            </Revelar>
            <Revelar as="p" retraso={2} className="max-w-[48ch] text-lg leading-relaxed text-[#5a5268]">
              Tres textos cortos que responden las dudas más comunes antes de elegir un repuesto.
            </Revelar>
          </div>
          <Revelar retraso={3}>
            <button type="button" onClick={() => setGuia(GUIAS[0])} className="th-caja-clara inline-flex h-12 items-center gap-2.5 !rounded-full px-6 font-display text-xs font-bold uppercase tracking-[0.1em] transition-transform hover:-translate-y-0.5">
              <BookOpen className="size-4 text-[#7a2bc4]" aria-hidden="true" /> Empezar a leer
            </button>
          </Revelar>
        </div>

        <ul className="mt-14 grid gap-6 md:grid-cols-3">
          {GUIAS.map((g, i) => (
            <Revelar as="li" key={g.archivo} retraso={i} className="th-expandir">
              <button type="button" onClick={() => setGuia(g)} className="th-caja-clara group flex h-full w-full flex-col overflow-hidden text-left transition-transform duration-500 hover:-translate-y-2">
                <span className="flex items-center gap-3 border-b border-[#e3dfe9] px-4 py-2.5 font-mono text-[0.68rem] text-[#6b637a]">
                  <span className="th-puntos-ventana" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                  </span>
                  {g.archivo}
                </span>
                <span className="relative block aspect-[16/9] overflow-hidden">
                  <Image src={g.imagen} alt="" fill sizes="(min-width: 768px) 30vw, 92vw" className="object-cover transition-transform duration-700 group-hover:scale-110" />
                  <span className="absolute inset-0 bg-gradient-to-tr from-[#7a2bc4]/75 via-[#b51ec0]/35 to-transparent" aria-hidden="true" />
                  <span className="absolute bottom-3 left-4 font-display text-2xl font-semibold uppercase text-white drop-shadow">{g.sobre}</span>
                </span>
                <span className="flex flex-1 flex-col gap-2 p-5">
                  <span className="font-display text-xl leading-snug text-[#110e18]">{g.titulo}</span>
                  <span className="text-sm leading-relaxed text-[#5a5268]">{g.resumen}</span>
                  <span className="mt-auto inline-flex items-center gap-2 pt-3 font-mono text-[0.65rem] font-bold uppercase tracking-[0.18em] text-[#110e18]">
                    Leer guía <ArrowRight className="th-flecha size-3.5 text-[#b51ec0]" aria-hidden="true" />
                  </span>
                </span>
              </button>
            </Revelar>
          ))}
        </ul>
      </section>

      <section id="preguntas" data-seccion="Preguntas" className="th-ancho mt-32 grid scroll-mt-24 gap-12 lg:grid-cols-[0.8fr_1.2fr]">
        <div className="flex flex-col items-start gap-5 lg:sticky lg:top-28 lg:self-start">
          <Revelar as="p" className="th-ceja">Preguntas frecuentes</Revelar>
          <Revelar as="h2" retraso={1} className="th-titulo">
            Respuestas <span className="texto-marca">antes de que preguntes.</span>
          </Revelar>
          <Revelar as="p" retraso={2} className="max-w-[40ch] text-lg text-[#5a5268]">Lo que más nos consultan en el mostrador.</Revelar>
          <Revelar retraso={3}>
            <button type="button" onClick={() => window.dispatchEvent(new Event('tecnifix:abrir-chat'))} className="th-caja-clara inline-flex h-12 items-center gap-2.5 !rounded-full px-6 font-display text-xs font-bold uppercase tracking-[0.1em] transition-transform hover:-translate-y-0.5">
              <MessageSquare className="size-4 text-[#7a2bc4]" aria-hidden="true" /> ¿Otra duda? Escríbenos
            </button>
          </Revelar>
        </div>
        <div className="flex flex-col gap-3">
          {PREGUNTAS.map(({ p, r }, i) => (
            <Revelar key={p} retraso={i}>
              <details className="th-caja-clara group px-5 transition-colors open:border-[#b51ec0]/50">
                <summary className="flex cursor-pointer list-none items-center gap-4 py-4 font-display text-lg text-[#15121c] [&::-webkit-details-marker]:hidden">
                  <span className="font-mono text-[0.65rem] text-[#b08a3c]">{String(i + 1).padStart(2, '0')}</span>
                  <span className="flex-1">{p}</span>
                  <Plus className="size-5 shrink-0 text-[#b51ec0] transition-transform duration-300 group-open:rotate-45" aria-hidden="true" />
                </summary>
                <p className="animate-in fade-in slide-in-from-top-1 pb-5 pl-9 pr-8 leading-relaxed text-[#4a4357] duration-300">{r}</p>
              </details>
            </Revelar>
          ))}
        </div>
      </section>

      <Dialog open={Boolean(guia)} onOpenChange={(v) => !v && setGuia(null)}>
        <DialogContent className="max-w-lg rounded-3xl border-white/10 bg-[#08070d] p-7">
          <p className="font-mono text-xs text-[#d9b46a]">{guia?.archivo}</p>
          <DialogTitle className="font-display text-2xl font-light leading-snug text-white">{guia?.titulo}</DialogTitle>
          <DialogDescription className="text-base">{guia?.resumen}</DialogDescription>
          <ol className="flex flex-col gap-3">
            {guia?.pasos.map((paso, i) => (
              <li key={paso} className="th-cascada flex gap-3 text-sm leading-relaxed text-white/90" style={{ animationDelay: `${i * 90}ms` }}>
                <span className="degradado-marca grid size-6 shrink-0 place-items-center rounded-full font-mono text-[0.65rem] text-white">{i + 1}</span>
                {paso}
              </li>
            ))}
          </ol>
        </DialogContent>
      </Dialog>
    </div>
  );
}
