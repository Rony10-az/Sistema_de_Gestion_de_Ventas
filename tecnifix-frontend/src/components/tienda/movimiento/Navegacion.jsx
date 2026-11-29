'use client';

// Scroll suave y transición entre páginas (fundido a negro con línea de carga).

import Lenis from 'lenis';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

let lenis = null;

// Baja suavemente hasta un elemento de la página (lo usan los rombos y los botones).
export function irA(elemento) {
  if (!elemento) return;
  if (lenis) lenis.scrollTo(elemento, { offset: -60, duration: 1.2 });
  else elemento.scrollIntoView({ behavior: 'smooth' });
}

export function ScrollSuave() {
  const pathname = usePathname();

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    lenis = new Lenis({
      lerp: 0.11,
      autoRaf: true,
      anchors: { offset: -60 },
      // Dentro de ventanas y paneles el scroll es el normal del navegador.
      prevent: (nodo) => nodo.getAttribute?.('role') === 'dialog',
    });
    // Los diálogos bloquean el scroll del body: el suave se detiene mientras tanto.
    const vigia = new MutationObserver(() => {
      if (document.body.hasAttribute('data-scroll-locked')) lenis.stop();
      else lenis.start();
    });
    vigia.observe(document.body, { attributes: true, attributeFilter: ['data-scroll-locked'] });
    return () => {
      vigia.disconnect();
      lenis.destroy();
      lenis = null;
    };
  }, []);

  useEffect(() => {
    lenis?.resize();
    if (lenis && !window.location.hash) lenis.scrollTo(0, { immediate: true, force: true });
  }, [pathname]);

  return null;
}

export function Transicion() {
  const router = useRouter();
  const pathname = usePathname();
  const [activo, setActivo] = useState(false);
  const esperas = useRef([]);

  useEffect(() => {
    const limpiar = () => {
      esperas.current.forEach(clearTimeout);
      esperas.current = [];
    };
    const alPulsar = (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const enlace = e.target.closest?.('a[href]');
      if (!enlace || enlace.target === '_blank' || enlace.hasAttribute('download')) return;
      const url = new URL(enlace.href, window.location.href);
      if (url.origin !== window.location.origin || url.pathname === window.location.pathname) return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      e.preventDefault();
      limpiar();
      setActivo(true);
      esperas.current.push(setTimeout(() => router.push(url.pathname + url.search + url.hash), 280));
      esperas.current.push(setTimeout(() => setActivo(false), 4000)); // por si la navegación falla
    };
    document.addEventListener('click', alPulsar, true);
    return () => {
      document.removeEventListener('click', alPulsar, true);
      limpiar();
    };
  }, [router]);

  // La página nueva ya está: se retira el telón.
  useEffect(() => {
    const id = setTimeout(() => setActivo(false), 180);
    return () => clearTimeout(id);
  }, [pathname]);

  return (
    <div className={`th-telon ${activo ? 'activo' : ''}`} aria-hidden="true">
      <span />
    </div>
  );
}
