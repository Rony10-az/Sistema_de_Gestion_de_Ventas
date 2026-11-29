'use client';

// Todo lo que rodea a las páginas de la tienda: cabecera, buscador (Ctrl+K), carrito,
// elementos fijos, barra de celular, scroll suave y transición entre páginas.

import { useEffect, useState } from 'react';
import { BuscadorTienda } from './BuscadorTienda';
import { Cabecera } from './Cabecera';
import { CarritoLateral } from './CarritoLateral';
import { DockMovil } from './DockMovil';
import { Flotantes } from './Flotantes';
import { Brillos } from './movimiento/Brillos';
import { ScrollSuave, Transicion } from './movimiento/Navegacion';

export function Marco({ children, pie }) {
  const [buscador, setBuscador] = useState(false);

  useEffect(() => {
    const alTeclear = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setBuscador((v) => !v);
      }
    };
    window.addEventListener('keydown', alTeclear);
    return () => window.removeEventListener('keydown', alTeclear);
  }, []);

  return (
    <div className="tienda">
      <a
        href="#contenido-tienda"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-white"
      >
        Saltar al contenido
      </a>
      <Cabecera alBuscar={() => setBuscador(true)} />
      <main id="contenido-tienda">{children}</main>
      {pie}
      <BuscadorTienda abierto={buscador} alCambiar={setBuscador} />
      <CarritoLateral />
      <Flotantes />
      <DockMovil alBuscar={() => setBuscador(true)} />
      <ScrollSuave />
      <Transicion />
      <Brillos />
    </div>
  );
}
