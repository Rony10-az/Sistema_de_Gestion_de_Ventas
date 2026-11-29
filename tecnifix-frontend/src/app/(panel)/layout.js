'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { EstadoPagina } from '@/components/errores/EstadoPagina';
import { destinosError } from '@/components/errores/codigos';
import Sidebar from '@/components/layout/Sidebar';
import Topbar from '@/components/layout/Topbar';
import estilos from '@/components/layout/Panel.module.css';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/useAuth';
import { puedeVer } from '@/lib/roles';

function PanelCargando() {
  return (
    <div className={`${estilos.tema} flex min-h-screen bg-background`} role="status" aria-label="Cargando el panel">
      <div className="hidden w-60 border-r border-border bg-card lg:block" />
      <div className="flex flex-1 flex-col gap-6 p-6 md:p-8">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    </div>
  );
}

export default function PanelLayout({ children }) {
  const { usuario, cargando } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!cargando && !usuario) {
      const destino = pathname + window.location.search + window.location.hash;
      router.replace(`/login?siguiente=${encodeURIComponent(destino)}`);
    }
  }, [cargando, usuario, pathname, router]);

  if (cargando || !usuario) return <PanelCargando />;

  return (
    <div className={`${estilos.tema} flex min-h-screen bg-background`}>
      <a href="#contenido" className="sr-only z-50 rounded-lg bg-background p-3 focus:not-sr-only focus:fixed focus:left-4 focus:top-3">
        Saltar al contenido
      </a>
      <Sidebar rol={usuario.rol} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main id="contenido" tabIndex={-1} className="mx-auto w-full max-w-[87rem] flex-1 p-4 md:px-8 md:py-7">
          {puedeVer(pathname, usuario.rol) ? children : (
            <EstadoPagina codigo={403} integrada acciones={[destinosError.panel]} />
          )}
        </main>
      </div>
    </div>
  );
}
