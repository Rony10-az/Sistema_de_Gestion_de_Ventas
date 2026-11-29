'use client';

// Motor de los "escenarios fijos" de la tienda: una sección alta cuyo contenido se queda
// quieto mientras se baja. Un solo bucle para toda la página calcula el avance (0 a 1) de
// cada escenario visible, lo escribe en la variable CSS --p y avisa a quien lo pida.

import { useEffect, useRef, useState } from 'react';

// Debe coincidir con la consulta de .th-escenario en app/(tienda)/tienda.css
export const CON_ESCENARIO = '(min-width: 1024px) and (min-height: 620px) and (prefers-reduced-motion: no-preference)';

const escenarios = new Set();
let cuadro = 0;
let observador = null;

function medirUno(e) {
  const r = e.el.getBoundingClientRect();
  const largo = r.height - window.innerHeight;
  const p = largo > 0 ? Math.min(1, Math.max(0, -r.top / largo)) : 1;
  if (Math.abs(p - e.p) < 0.0005 && p !== 0 && p !== 1) return;
  if (p === e.p) return;
  e.p = p;
  e.el.style.setProperty('--p', p.toFixed(4));
  e.alAvanzar.current?.(p);
}

function medir() {
  cuadro = 0;
  escenarios.forEach((e) => e.visible && medirUno(e));
}

function pedir() {
  if (!cuadro) cuadro = requestAnimationFrame(medir);
}

function registrar(el, alAvanzar) {
  const entrada = { el, alAvanzar, visible: true, p: -1 };
  if (!observador) {
    observador = new IntersectionObserver(
      (cambios) =>
        cambios.forEach((c) => {
          escenarios.forEach((e) => {
            if (e.el !== c.target) return;
            e.visible = c.isIntersecting;
            medirUno(e); // al salir queda en 0 o 1, no a medias
          });
        }),
      { rootMargin: '10% 0px' },
    );
  }
  if (escenarios.size === 0) {
    window.addEventListener('scroll', pedir, { passive: true });
    window.addEventListener('resize', pedir);
  }
  escenarios.add(entrada);
  observador.observe(el);
  medirUno(entrada);
  return () => {
    observador.unobserve(el);
    escenarios.delete(entrada);
    el.style.removeProperty('--p');
    if (escenarios.size === 0) {
      window.removeEventListener('scroll', pedir);
      window.removeEventListener('resize', pedir);
      cancelAnimationFrame(cuadro);
      cuadro = 0;
    }
  };
}

export function useMedia(consulta) {
  const [cumple, setCumple] = useState(false);
  useEffect(() => {
    const m = window.matchMedia(consulta);
    const actualizar = () => setCumple(m.matches);
    actualizar();
    m.addEventListener('change', actualizar);
    return () => m.removeEventListener('change', actualizar);
  }, [consulta]);
  return cumple;
}

// const { ref, fijo } = useEscenario((p) => …);  `fijo` es false en celular o con menos movimiento.
export function useEscenario(alAvanzar) {
  const ref = useRef(null);
  const fijo = useMedia(CON_ESCENARIO);
  const funcion = useRef(alAvanzar);
  funcion.current = alAvanzar;

  useEffect(() => {
    if (!fijo || !ref.current) return undefined;
    return registrar(ref.current, funcion);
  }, [fijo]);

  return { ref, fijo };
}

// ¿El elemento está en pantalla? (para pausar videos y animaciones que no se ven)
export function useEnPantalla({ unaVez = false, margen = '0px' } = {}) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(
      ([e]) => {
        setVisible(e.isIntersecting);
        if (e.isIntersecting && unaVez) io.disconnect();
      },
      { rootMargin: margen },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [unaVez, margen]);
  return [ref, visible];
}
