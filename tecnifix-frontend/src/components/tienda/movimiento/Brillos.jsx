'use client';

// Dos cuidados de la tienda:
// 1) El "reflector": cada pocos segundos un destello recorre UNA caja o un título de los
//    que se ven (y también al entrar en pantalla). Entre destellos no cuesta nada.
// 2) Pausa las animaciones de las secciones que están fuera de pantalla.

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

const BRILLAN = '.th-caja, .th-reflejo, .th-titulo';
const SECCIONES = 'main section, main > div, footer';
const DURA = 1600;

export function Brillos() {
  const pathname = usePathname();

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const visibles = new Set();
    const esperas = new Set();
    const despues = (fn, ms) => {
      const id = setTimeout(() => {
        esperas.delete(id);
        fn();
      }, ms);
      esperas.add(id);
    };
    const brillar = (el) => {
      if (!el.isConnected || el.classList.contains('th-brilla')) return;
      el.classList.add('th-brilla');
      despues(() => el.classList.remove('th-brilla'), DURA);
    };

    const vistos = new IntersectionObserver(
      (cambios) =>
        cambios.forEach((c, i) => {
          if (c.isIntersecting) {
            visibles.add(c.target);
            despues(() => visibles.has(c.target) && brillar(c.target), 450 + (i % 5) * 180);
          } else visibles.delete(c.target);
        }),
      { threshold: 0.45 },
    );
    const quietud = new IntersectionObserver(
      (cambios) => cambios.forEach((c) => c.target.toggleAttribute('data-quieto', !c.isIntersecting)),
      { rootMargin: '160px 0px' },
    );

    // Las cajas que aparecen después (filtros, cambios de producto) también se registran.
    const registrados = new WeakSet();
    const buscar = () => {
      document.querySelectorAll(BRILLAN).forEach((el) => {
        if (registrados.has(el)) return;
        registrados.add(el);
        vistos.observe(el);
      });
      document.querySelectorAll(SECCIONES).forEach((el) => quietud.observe(el));
    };
    buscar();
    const repaso = setInterval(buscar, 1500);

    let turno = 0;
    const ronda = setInterval(() => {
      if (document.hidden || !visibles.size) return;
      const lista = [...visibles].filter((el) => el.isConnected);
      if (lista.length) brillar(lista[turno++ % lista.length]);
    }, 2300);

    return () => {
      clearInterval(repaso);
      clearInterval(ronda);
      esperas.forEach(clearTimeout);
      vistos.disconnect();
      quietud.disconnect();
    };
  }, [pathname]);

  return null;
}
