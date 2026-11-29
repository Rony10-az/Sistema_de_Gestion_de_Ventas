'use client';

// Chat de ayuda con respuestas automáticas a las dudas más comunes.

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { SendHorizontal, X } from 'lucide-react';
import { cn } from '../../lib/utils';
import { PREGUNTAS } from '../../mocks/tienda.mock';

const MAX = 200;

// Se revisan en orden: primero los temas concretos y al final los generales ("hay", "tienen").
const RESPUESTAS = [
  { claves: ['boleta', 'factura', 'comprobante', 'ruc'], texto: PREGUNTAS[2].r },
  { claves: ['garant', 'falla', 'devol'], texto: PREGUNTAS[3].r },
  { claves: ['pago', 'pagar', 'yape', 'tarjeta', 'efectivo', 'reserv'], texto: PREGUNTAS[4].r },
  { claves: ['instal', 'ssd', 'ram', 'memoria', 'pantalla', 'bateria'], texto: PREGUNTAS[5].r },
  { claves: ['horario', 'hora', 'abren', 'abierto', 'atienden'], texto: 'Atendemos de lunes a sábado, de 9:00 a 19:00.' },
  { claves: ['precio', 'cuanto', 'cuesta', 'igv'], texto: 'Todos los precios del catálogo ya incluyen IGV. Lo que ves es lo que pagas.', enlace: { texto: 'Ver precios', href: '/catalogo' } },
  { claves: ['envio', 'delivery', 'lima'], texto: 'Hacemos envíos a todo Lima en 24 a 48 horas, o puedes recoger gratis en tienda el mismo día.' },
  { claves: ['compatib', 'modelo', 'sirve', 'cual'], texto: PREGUNTAS[0].r, enlace: { texto: 'Abrir el asistente', href: '/#asistente' } },
  { claves: ['stock', 'hay', 'tienen', 'disponible', 'queda'], texto: PREGUNTAS[1].r, enlace: { texto: 'Ver el catálogo', href: '/catalogo' } },
];

const SUGERENCIAS = ['¿El stock es real?', '¿Me dan factura?', '¿Qué garantía tienen?', '¿Cuál es el horario?'];

const normalizar = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

function responder(pregunta) {
  const q = normalizar(pregunta);
  return (
    RESPUESTAS.find((r) => r.claves.some((c) => q.includes(c))) ?? {
      texto: 'No tengo esa respuesta guardada. Prueba con el asistente de compra o pregúntanos en tienda.',
      enlace: { texto: 'Ver preguntas frecuentes', href: '/#preguntas' },
    }
  );
}

export function Chat({ alCerrar }) {
  const [mensajes, setMensajes] = useState([
    { de: 'tienda', texto: 'Hola, soy el asistente de TecniFix. ¿En qué te ayudo? Elige una pregunta o escríbela.' },
  ]);
  const [texto, setTexto] = useState('');
  const [escribiendo, setEscribiendo] = useState(false);
  const lista = useRef(null);
  const campo = useRef(null);

  useEffect(() => {
    campo.current?.focus();
  }, []);
  useEffect(() => {
    lista.current?.scrollTo({ top: lista.current.scrollHeight, behavior: 'smooth' });
  }, [mensajes, escribiendo]);

  function enviar(pregunta) {
    const limpio = pregunta.trim();
    if (!limpio || limpio.length > MAX || escribiendo) return;
    setMensajes((m) => [...m, { de: 'cliente', texto: limpio }]);
    setTexto('');
    setEscribiendo(true);
    setTimeout(() => {
      setMensajes((m) => [...m, { de: 'tienda', ...responder(limpio) }]);
      setEscribiendo(false);
    }, 650);
  }

  return (
    <div
      role="dialog"
      data-lenis-prevent
      aria-label="Chat de ayuda de TecniFix"
      className="vidrio absolute bottom-[calc(100%+0.75rem)] left-0 flex h-[30rem] max-h-[70vh] w-[22rem] max-w-[calc(100vw-2rem)] animate-in flex-col overflow-hidden rounded-3xl bg-[hsl(270_20%_5%/0.97)] fade-in slide-in-from-bottom-3 duration-300"
      onKeyDown={(e) => e.key === 'Escape' && alCerrar()}
    >
      <div className="degradado-marca flex items-center justify-between px-5 py-4">
        <div>
          <p className="font-display font-semibold text-white">TecniFix · Ayuda</p>
          <p className="flex items-center gap-1.5 text-xs text-white/80">
            <span className="size-1.5 animate-respirar rounded-full bg-white" aria-hidden="true" /> Respuestas automáticas
          </p>
        </div>
        <button type="button" onClick={alCerrar} className="rounded-full p-1.5 text-white/90 hover:bg-white/15" aria-label="Cerrar chat">
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>

      <ol ref={lista} className="flex flex-1 flex-col gap-3 overflow-y-auto p-4" aria-live="polite">
        {mensajes.map((m, i) => (
          <li
            key={i}
            className={cn(
              'max-w-[85%] animate-in rounded-2xl px-4 py-2.5 text-sm leading-relaxed fade-in slide-in-from-bottom-1',
              m.de === 'cliente' ? 'self-end rounded-br-md bg-primary/25 text-white' : 'self-start rounded-bl-md bg-white/[0.06] text-white/90',
            )}
          >
            {m.texto}
            {m.enlace && (
              <Link href={m.enlace.href} onClick={alCerrar} className="mt-2 block font-semibold text-accent-foreground hover:underline">
                {m.enlace.texto} →
              </Link>
            )}
          </li>
        ))}
        {escribiendo && (
          <li className="flex gap-1 self-start rounded-2xl bg-white/[0.06] px-4 py-3" aria-label="Escribiendo">
            {[0, 1, 2].map((d) => (
              <span key={d} className="size-1.5 animate-respirar rounded-full bg-white/60" style={{ animationDelay: `${d * 150}ms` }} />
            ))}
          </li>
        )}
      </ol>

      <div className="sin-barra flex gap-2 overflow-x-auto px-4 pb-3">
        {SUGERENCIAS.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => enviar(s)}
            className="shrink-0 rounded-full border border-white/10 px-3 py-1.5 text-xs text-white/85 hover:border-primary/50 hover:text-white"
          >
            {s}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          enviar(texto);
        }}
        className="flex items-center gap-2 border-t border-white/[0.08] p-3"
      >
        <label htmlFor="chat-texto" className="sr-only">
          Escribe tu pregunta
        </label>
        <input
          id="chat-texto"
          ref={campo}
          value={texto}
          maxLength={MAX}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="Escribe tu pregunta…"
          className="h-10 flex-1 rounded-full border border-white/10 bg-white/[0.03] px-4 text-sm text-white outline-none placeholder:text-muted-foreground focus:border-primary/60"
        />
        <button
          type="submit"
          disabled={!texto.trim() || escribiendo}
          className="degradado-marca grid size-10 shrink-0 place-items-center rounded-full text-white disabled:opacity-40"
          aria-label="Enviar pregunta"
        >
          <SendHorizontal className="size-4" aria-hidden="true" />
        </button>
      </form>
    </div>
  );
}
