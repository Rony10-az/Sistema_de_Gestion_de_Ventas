'use client';

// Motor de los "escenarios fijos": una sección alta cuyo contenido se queda quieto mientras
// se baja. Un solo bucle calcula el avance (0 a 1) y escribe el estilo SOLO en las piezas
// marcadas con data-a, y solo cuando cambian: así el scroll no recalcula toda la sección.
// Para no forzar al navegador a medir en cada cuadro, las posiciones se guardan y se
// vuelven a tomar cuando cambia el tamaño de la página.

import { useEffect, useRef, useState } from 'react';

// Debe coincidir con la consulta de .th-escenario en app/(tienda)/tienda.css
export const CON_ESCENARIO = '(min-width: 1024px) and (min-height: 620px) and (prefers-reduced-motion: no-preference)';

// Marca una pieza animada: {...anim('entra', 0.3, { dy: 40 })}
// tipos: palabra (se enciende) · entra (aparece) · sube (de abajo a su sitio) ·
// mueve (de un costado a su sitio) · llena (línea) · acerca (foto de fondo)
export function anim(tipo, ini = 0, { k, dx, dy, escala } = {}) {
  return { 'data-a': tipo, 'data-ini': ini, 'data-k': k, 'data-dx': dx, 'data-dy': dy, 'data-escala': escala };
}

const K = { palabra: 22, entra: 12, sube: 8, mueve: 8, llena: 2.6, acerca: 1 };

const ESTILOS = {
  palabra: (s, u) => {
    s.opacity = (0.16 + u * 0.84).toFixed(3);
  },
  entra: (s, u, n) => {
    s.opacity = u.toFixed(3);
    s.transform = u === 1 ? 'none' : `translate3d(${(1 - u) * n.dx}px, ${(1 - u) * n.dy}px, 0)`;
    s.visibility = u === 0 ? 'hidden' : '';
  },
  sube: (s, u, n) => {
    s.transform = `translate3d(0, ${(1 - u) * n.dy}vh, 0) scale(${1 + (1 - u) * n.escala})`;
  },
  mueve: (s, u, n) => {
    s.transform = `translate3d(${(1 - u) * n.dx}vw, 0, 0) scale(${1 + (1 - u) * n.escala})`;
  },
  llena: (s, u) => {
    s.transform = `scaleX(${u})`;
  },
  acerca: (s, u, n, p) => {
    s.transform = `scale(${(1.04 + p * 0.1).toFixed(4)})`;
  },
};

const escenarios = new Set();
let cuadro = 0;
let enPantalla = null;
let tamanos = null;

function leerPiezas(el) {
  return [...el.querySelectorAll('[data-a]')].map((nodo) => {
    const d = nodo.dataset;
    return {
      nodo,
      tipo: d.a,
      ini: Number(d.ini || 0),
      k: Number(d.k || K[d.a]),
      dx: Number(d.dx || 0),
      dy: Number(d.dy ?? (d.a === 'entra' ? 42 : 0)),
      escala: Number(d.escala || 0),
      u: -1,
    };
  });
}

function ubicar(e) {
  e.arriba = e.el.getBoundingClientRect().top + window.scrollY;
  e.largo = e.el.offsetHeight - window.innerHeight;
}

function pintar(e, y) {
  const p = e.largo > 0 ? Math.min(1, Math.max(0, (y - e.arriba) / e.largo)) : 1;
  const paso = Math.round(p * 1000) / 1000;
  if (paso === e.p) return;
  e.p = paso;
  for (const n of e.piezas) {
    // 'acerca' sigue el avance completo; las demás tienen su propio tramo
    const u = n.tipo === 'acerca' ? paso : Math.round(Math.min(1, Math.max(0, (paso - n.ini) * n.k)) * 200) / 200;
    if (u === n.u) continue;
    n.u = u;
    ESTILOS[n.tipo](n.nodo.style, u, n, paso);
  }
  e.alAvanzar.current?.(paso);
}

function medir() {
  cuadro = 0;
  const y = window.scrollY;
  escenarios.forEach((e) => e.visible && pintar(e, y));
}

function pedir() {
  if (!cuadro) cuadro = requestAnimationFrame(medir);
}

function reubicar() {
  escenarios.forEach(ubicar);
  escenarios.forEach((e) => {
    e.p = -1;
  });
  pedir();
}

function encender() {
  enPantalla = new IntersectionObserver(
    (cambios) =>
      cambios.forEach((c) => {
        escenarios.forEach((e) => {
          if (e.el !== c.target) return;
          e.visible = c.isIntersecting;
          pintar(e, window.scrollY); // al salir queda en 0 o 1, no a medias
        });
      }),
    { rootMargin: '10% 0px' },
  );
  tamanos = new ResizeObserver(reubicar);
  tamanos.observe(document.body);
  window.addEventListener('scroll', pedir, { passive: true });
  window.addEventListener('resize', reubicar);
}

function apagar() {
  enPantalla.disconnect();
  tamanos.disconnect();
  window.removeEventListener('scroll', pedir);
  window.removeEventListener('resize', reubicar);
  cancelAnimationFrame(cuadro);
  cuadro = 0;
}

function registrar(el, alAvanzar) {
  if (escenarios.size === 0) encender();
  const entrada = { el, alAvanzar, visible: true, p: -1, piezas: leerPiezas(el) };
  ubicar(entrada);
  escenarios.add(entrada);
  enPantalla.observe(el);
  pintar(entrada, window.scrollY);
  return () => {
    enPantalla.unobserve(el);
    escenarios.delete(entrada);
    entrada.piezas.forEach((n) => ['opacity', 'transform', 'visibility'].forEach((c) => n.nodo.style.removeProperty(c)));
    if (escenarios.size === 0) apagar();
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
