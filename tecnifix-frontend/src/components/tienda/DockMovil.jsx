'use client';

// Barra inferior del celular (Inicio, Menú, Buscar, Tienda, Carrito, Cuenta) y menú a
// pantalla completa con las secciones numeradas.

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ArrowRight, ChevronDown, Home, LayoutGrid, Menu, Search, ShoppingBag, User } from 'lucide-react';
import { useCarrito } from '../../context/CarritoContext';
import { cn } from '../../lib/utils';
import { CONTACTO } from '../../mocks/tienda.mock';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '../ui/sheet';
import { Logo } from './Cabecera';
import { useCatalogoTienda } from '../../context/CatalogoTiendaContext';
import { menuDesdeCatalogo } from './cabecera/menu';

export function DockMovil({ alBuscar }) {
  const pathname = usePathname();
  const catalogo = useCatalogoTienda();
  const menuTienda = menuDesdeCatalogo(catalogo);
  const { unidades, setAbierto } = useCarrito();
  const [menu, setMenu] = useState(false);

  useEffect(() => setMenu(false), [pathname]);

  const items = [
    { texto: 'Inicio', icono: Home, href: '/', activo: pathname === '/' },
    { texto: 'Menú', icono: Menu, alPulsar: () => setMenu(true) },
    { texto: 'Buscar', icono: Search, alPulsar: alBuscar },
    { texto: 'Tienda', icono: LayoutGrid, href: '/catalogo', activo: pathname.startsWith('/catalogo') },
    { texto: 'Carrito', icono: ShoppingBag, alPulsar: () => setAbierto(true), cuenta: unidades },
    { texto: 'Cuenta', icono: User, href: '/login' },
  ];
  const clase = (activo) => cn('relative flex h-full flex-col items-center justify-center gap-1 text-[0.65rem]', activo ? 'text-white' : 'text-[#a9b1c3]');

  return (
    <>
      <nav aria-label="Accesos" className="fixed inset-x-0 bottom-0 z-40 grid h-16 grid-cols-6 border-t border-white/[0.08] bg-[#050409]/[0.98] lg:hidden">
        {items.map(({ texto, icono: Icono, href, alPulsar, activo, cuenta }) => {
          const contenido = (
            <>
              {activo && <span className="degradado-marca absolute top-0 h-0.5 w-8 rounded-full" aria-hidden="true" />}
              <Icono className="size-5" aria-hidden="true" />
              {texto}
              {cuenta > 0 && (
                <span className="degradado-marca absolute right-[18%] top-1.5 grid min-w-4 place-items-center rounded-full px-1 font-mono text-[0.6rem] text-white">{cuenta}</span>
              )}
            </>
          );
          return href ? (
            <Link key={texto} href={href} className={clase(activo)} aria-current={activo ? 'page' : undefined}>
              {contenido}
            </Link>
          ) : (
            <button key={texto} type="button" onClick={alPulsar} className={clase(false)}>
              {contenido}
            </button>
          );
        })}
      </nav>

      <Sheet open={menu} onOpenChange={setMenu}>
        <SheetContent side="left" className="flex h-full w-screen max-w-none flex-col gap-0 overflow-y-auto border-0 bg-[#050409] p-5 sm:max-w-none">
          <SheetTitle className="sr-only">Menú</SheetTitle>
          <SheetDescription className="sr-only">Secciones de la tienda</SheetDescription>
          <Logo />
          <div className="mt-6 flex flex-col">
            {menuTienda.map((m, i) => (
              <details key={m.id} className="th-cascada group border-b border-white/[0.07]" style={{ animationDelay: `${i * 60}ms` }}>
                <summary className="flex cursor-pointer list-none items-center gap-4 py-4 font-display text-xl font-light text-white [&::-webkit-details-marker]:hidden">
                  <span className="font-mono text-[0.65rem] text-[#d9b46a]">{String(i + 1).padStart(2, '0')}</span>
                  {m.nombre}
                  <span className="ml-auto grid size-8 place-items-center rounded-full border border-white/10">
                    <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden="true" />
                  </span>
                </summary>
                <ul className="pb-3 pl-9">
                  {m.enlaces.map((e) => (
                    <li key={e.href}>
                      <Link href={e.href} onClick={() => setMenu(false)} className="block py-2 text-[0.95rem] text-white/85">
                        {e.texto}
                      </Link>
                    </li>
                  ))}
                </ul>
              </details>
            ))}
          </div>
          <div className="mt-auto flex flex-col gap-3 pt-8">
            <Link href="/#asistente" onClick={() => setMenu(false)} className="th-boton">
              Encontrar mi repuesto <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            {catalogo.demo && <p className="text-center text-xs text-muted-foreground">
              {CONTACTO.telefono} · {CONTACTO.correo}
            </p>}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
