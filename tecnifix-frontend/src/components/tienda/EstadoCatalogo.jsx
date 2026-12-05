'use client';

import { useCatalogoTienda } from '../../context/CatalogoTiendaContext';

export function EstadoCatalogo() {
  const { estado, reintentar } = useCatalogoTienda();
  if (estado === 'listo') return null;

  return (
    <div className="my-8 flex flex-wrap items-center gap-3">
      {estado === 'cargando' ? (
        <p role="status" className="text-muted-foreground">Cargando catálogo…</p>
      ) : (
        <>
          <p role="alert" className="text-white">El catálogo no está disponible en este momento.</p>
          <button type="button" className="th-boton-borde th-boton-chico" onClick={reintentar}>Reintentar</button>
        </>
      )}
    </div>
  );
}
