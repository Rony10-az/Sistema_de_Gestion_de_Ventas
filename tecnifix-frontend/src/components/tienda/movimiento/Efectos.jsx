'use client';

// Piezas de movimiento de la tienda: título que se enciende por palabras, texto que se
// escribe con cursor y video de fondo que solo corre cuando está en pantalla.

import { useEffect, useState } from 'react';
import { cn } from '../../../lib/utils';
import { anim, useEnPantalla } from './escenario';

// partes: [{ texto, marca }] · "desde" y "hasta" son el tramo del avance en que se encienden.
export function Palabras({ partes, desde = 0, hasta = 0.3 }) {
  const palabras = partes.flatMap(({ texto, marca, salto }) =>
    texto.split(' ').map((p, i, lista) => ({ p, marca, salto: salto && i === lista.length - 1 })),
  );
  const paso = (hasta - desde) / palabras.length;

  return (
    <>
      <span className="sr-only">{partes.map((x) => x.texto).join(' ')}</span>
      <span aria-hidden="true" className="th-reflejo">
        {palabras.map((w, i) => (
          <span key={`${w.p}-${i}`}>
            <span className={cn('th-palabra', w.marca ? 'texto-marca' : 'th-metal')} style={{ '--orden': i }} {...anim('palabra', Number((desde + i * paso).toFixed(4)))}>
              {w.p}
            </span>
            {w.salto ? <br /> : ' '}
          </span>
        ))}
      </span>
    </>
  );
}

// Escribe las líneas letra por letra cuando entran en pantalla.
export function TextoEscrito({ lineas, className, velocidad = 55 }) {
  const [ref, visible] = useEnPantalla({ unaVez: true, margen: '0px 0px -15% 0px' });
  const total = lineas.reduce((n, l) => n + l.texto.length, 0);
  const [letras, setLetras] = useState(0);

  useEffect(() => {
    if (!visible) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setLetras(total);
      return undefined;
    }
    const id = setInterval(() => {
      setLetras((n) => {
        if (n >= total) clearInterval(id);
        return Math.min(n + 1, total);
      });
    }, velocidad);
    return () => clearInterval(id);
  }, [visible, total, velocidad]);

  let antes = 0;
  return (
    <h2 ref={ref} className={className} aria-label={lineas.map((l) => l.texto).join(' ')}>
      {lineas.map((l) => {
        const escritas = Math.max(0, Math.min(l.texto.length, letras - antes));
        const activa = letras >= antes && letras < antes + l.texto.length;
        antes += l.texto.length;
        return (
          <span key={l.texto} className="block" aria-hidden="true">
            <span className={cn(l.marca && 'texto-marca', activa && 'th-cursor')}>{l.texto.slice(0, escritas)}</span>
            {/* El resto, invisible, reserva el espacio para que nada salte */}
            <span className="invisible">{l.texto.slice(escritas)}</span>
          </span>
        );
      })}
    </h2>
  );
}

export function VideoFondo({ nombre, className }) {
  const [ref, visible] = useEnPantalla({ margen: '15% 0px' });

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (visible && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) v.play().catch(() => {});
    else v.pause();
  }, [visible, ref]);

  return (
    <video
      ref={ref}
      className={className}
      muted
      loop
      playsInline
      preload="none"
      poster={`/video/${nombre}.jpg`}
      aria-hidden="true"
      tabIndex={-1}
    >
      <source src={`/video/${nombre}.webm`} type="video/webm" />
    </video>
  );
}
