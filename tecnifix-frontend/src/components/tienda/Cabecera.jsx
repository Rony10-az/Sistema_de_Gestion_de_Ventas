'use client';

// Cabecera delgada de la tienda: logo, menú en píldora con mega menú animado, buscador
// (Ctrl+K), botón principal, acceso del personal y carrito. Debajo, la línea de avance.

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronDown, LayoutDashboard, LogIn, Search, ShoppingBag, User } from 'lucide-react';
import { EscudoTecniFix } from '../layout/EscudoTecniFix';
import { useAuth } from '../../hooks/useAuth';
import { useCarrito } from '../../context/CarritoContext';
import { formatearSoles } from '../../lib/formato';
import { cn } from '../../lib/utils';
import { useCatalogoTienda } from '../../context/CatalogoTiendaContext';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from '../ui/dropdown-menu';
import { BarraAnuncio } from './cabecera/BarraAnuncio';
import { menuDesdeCatalogo } from './cabecera/menu';

export function Logo({ className }) {
  return (
    <Link href="/" className={cn('flex shrink-0 items-center gap-2.5', className)} aria-label="TecniFix, inicio">
      <EscudoTecniFix className="shrink-0" />
      <span className="font-display text-[1.15rem] font-semibold tracking-tight text-white">
        Tecni<span className="texto-marca">Fix</span>
      </span>
    </Link>
  );
}

function PanelMega({ seccion, indice, alCerrar }) {
  const { productoPorSlug } = useCatalogoTienda();
  const destacado = productoPorSlug(seccion.destacado);
  const numero = String(indice + 1).padStart(2, '0');

  return (
    <div className="absolute inset-x-0 top-full hidden pt-2 lg:block">
      <div className="th-ancho">
        <div className="th-panel puntos grid grid-cols-[1fr_1.25fr_0.85fr] overflow-hidden rounded-3xl border border-white/10 bg-[#07060b] shadow-[0_40px_80px_-24px_rgb(0_0_0/0.95)]">
          <div className="flex flex-col gap-3.5 border-r border-white/[0.06] p-7">
            <p className="th-cascada font-mono text-[0.62rem] uppercase tracking-[0.2em] text-muted-foreground">
              <span className="text-[#d9b46a]">{numero}</span> &nbsp;{seccion.eyebrow}
            </p>
            <p className="th-cascada font-display text-[1.7rem] font-light leading-tight text-white" style={{ animationDelay: '50ms' }}>
              {seccion.nombre}
            </p>
            <p className="th-cascada max-w-[40ch] text-sm leading-relaxed text-muted-foreground" style={{ animationDelay: '90ms' }}>
              {seccion.descripcion}
            </p>
            <Link
              href={seccion.enlace.href}
              onClick={alCerrar}
              className="th-cascada group mt-1 inline-flex w-fit items-center gap-2 border-b border-primary/60 pb-1 text-sm font-semibold text-white"
              style={{ animationDelay: '130ms' }}
            >
              {seccion.enlace.texto}
              <ArrowRight className="th-flecha size-4 text-accent-foreground" aria-hidden="true" />
            </Link>
          </div>

          <ul className="grid grid-cols-2 content-start gap-x-4 gap-y-0.5 p-6">
            {seccion.enlaces.map((e, i) => (
              <li key={e.href} className="th-cascada" style={{ animationDelay: `${80 + i * 55}ms` }}>
                <Link
                  href={e.href}
                  onClick={alCerrar}
                  className="group flex items-baseline gap-3 rounded-xl border border-transparent px-3 py-3 text-[0.9rem] text-white/90 transition-colors hover:border-white/[0.08] hover:bg-white/[0.04] hover:text-white"
                >
                  <span className="font-mono text-[0.62rem] text-[#d9b46a]">{String(i + 1).padStart(2, '0')}</span>
                  <span className="transition-transform duration-300 group-hover:translate-x-1.5">{e.texto}</span>
                </Link>
              </li>
            ))}
          </ul>

          {destacado && <Link
            href={`/catalogo/${destacado.slug}`}
            onClick={alCerrar}
            className="th-cascada group m-3 flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-black transition-colors hover:border-primary/50"
            style={{ animationDelay: '150ms' }}
          >
            <span className="relative block min-h-32 flex-1 overflow-hidden">
              <Image src={destacado.imagenes[0]} alt="" fill sizes="22rem" className="object-cover transition-transform duration-700 group-hover:scale-110" />
            </span>
            <span className="flex flex-col gap-1.5 p-4">
              <span className="th-chip-oro">Destacado</span>
              <span className="font-display text-base text-white">{destacado.nombre}</span>
              <span className="text-sm text-muted-foreground">{formatearSoles(destacado.precio_venta)}</span>
            </span>
          </Link>}
        </div>
      </div>
    </div>
  );
}

function MenuCuenta() {
  const { usuario } = useAuth();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="hidden size-10 place-items-center rounded-full text-white/90 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:grid"
          aria-label="Cuenta"
        >
          <User className="size-[1.15rem]" aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64 rounded-2xl p-2">
        <DropdownMenuLabel className="font-normal">
          <span className="etiqueta text-[0.6rem]">Personal de la tienda</span>
          <span className="mt-1 block text-sm text-muted-foreground">
            {usuario ? `Sesión iniciada como ${usuario.nombre}` : 'Ventas, inventario y reportes.'}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild className="gap-2 rounded-xl py-2.5">
          <Link href={usuario ? '/dashboard' : '/login'}>
            {usuario ? <LayoutDashboard className="size-4" aria-hidden="true" /> : <LogIn className="size-4" aria-hidden="true" />}
            {usuario ? 'Ir al panel' : 'Acceso del personal'}
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function Cabecera({ alBuscar }) {
  const { unidades, setAbierto: abrirCarrito } = useCarrito();
  const pathname = usePathname();
  const catalogo = useCatalogoTienda();
  const menu = menuDesdeCatalogo(catalogo);
  const [abierta, setAbierta] = useState(null);
  const barra = useRef(null);
  const cierre = useRef(null);

  useEffect(() => {
    let cuadro = 0;
    let total = 0;
    const actualizar = () => {
      cuadro = 0;
      if (barra.current) barra.current.style.transform = `scaleX(${total > 0 ? Math.min(1, window.scrollY / total) : 0})`;
    };
    // El alto de la página solo se mide cuando cambia, no en cada cuadro de scroll.
    const tamanos = new ResizeObserver(() => {
      total = document.documentElement.scrollHeight - window.innerHeight;
      actualizar();
    });
    tamanos.observe(document.body);
    const alDesplazar = (e) => {
      if (e?.type === 'scroll') setAbierta(null); // el mega menú se cierra al desplazarse
      if (!cuadro) cuadro = requestAnimationFrame(actualizar);
    };
    window.addEventListener('scroll', alDesplazar, { passive: true });
    window.addEventListener('resize', alDesplazar);
    return () => {
      tamanos.disconnect();
      window.removeEventListener('scroll', alDesplazar);
      window.removeEventListener('resize', alDesplazar);
      cancelAnimationFrame(cuadro);
    };
  }, []);

  useEffect(() => setAbierta(null), [pathname]);

  useEffect(() => {
    if (!abierta) return undefined;
    const alTeclear = (e) => e.key === 'Escape' && setAbierta(null);
    window.addEventListener('keydown', alTeclear);
    return () => window.removeEventListener('keydown', alTeclear);
  }, [abierta]);

  const abrirCon = (id) => {
    clearTimeout(cierre.current);
    setAbierta(id);
  };
  const cerrarLuego = () => {
    clearTimeout(cierre.current);
    cierre.current = setTimeout(() => setAbierta(null), 160);
  };

  const seccion = menu.find((m) => m.id === abierta);

  return (
    <>
      {catalogo.demo && <BarraAnuncio />}
      <header
        className="sticky top-0 z-40 border-b border-white/[0.06] bg-[#030305]/[0.97]"
        onPointerLeave={cerrarLuego}
        onPointerEnter={() => clearTimeout(cierre.current)}
      >
        <div className="mx-auto flex h-[var(--cabecera)] max-w-[1480px] items-center gap-3 px-4 md:px-8">
          <Logo />

          <nav aria-label="Categorías" className="mx-auto hidden lg:block">
            <ul className="flex items-center gap-0.5 rounded-full border border-white/[0.08] bg-gradient-to-b from-white/[0.045] to-white/[0.015] p-1 shadow-[inset_0_1px_0_rgb(255_255_255/0.05),0_10px_30px_-18px_rgb(0_0_0/0.9)]">
              {menu.map((m) => (
                <li key={m.id}>
                  <button
                    type="button"
                    aria-expanded={abierta === m.id}
                    onPointerEnter={(e) => e.pointerType === 'mouse' && abrirCon(m.id)}
                    onClick={() => setAbierta((a) => (a === m.id ? null : m.id))}
                    className={cn(
                      'flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 font-display text-[0.72rem] font-medium uppercase tracking-[0.09em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring 2xl:px-4',
                      abierta === m.id ? 'border-primary/60 bg-primary/15 text-white' : 'border-transparent text-white/85 hover:text-white',
                    )}
                  >
                    {m.titulo}
                    <ChevronDown className={cn('size-3 opacity-60 transition-transform duration-300', abierta === m.id && 'rotate-180')} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          <div className="ml-auto flex items-center gap-1.5 lg:ml-0">
            <button
              type="button"
              onClick={alBuscar}
              className="flex h-10 items-center gap-2.5 rounded-full border border-white/[0.08] bg-white/[0.025] px-3 text-sm text-[#a9b1c3] transition-colors hover:border-primary/50 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label="Buscar productos (Control más K)"
            >
              <Search className="size-4" aria-hidden="true" />
              <span className="hidden 2xl:inline">Buscar</span>
              <kbd className="th-tecla hidden 2xl:inline">Ctrl K</kbd>
            </button>
            <span className="hidden xl:block">
              <Link href="/#asistente" className="th-boton th-boton-chico">
                Mi repuesto <ArrowRight className="th-flecha size-3.5" aria-hidden="true" />
              </Link>
            </span>
            <MenuCuenta />
            <button
              type="button"
              onClick={() => abrirCarrito(true)}
              className="relative grid size-10 place-items-center rounded-full text-white/90 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label={`Abrir carrito, ${unidades} productos`}
            >
              <ShoppingBag className="size-[1.15rem]" aria-hidden="true" />
              {unidades > 0 && (
                <span key={unidades} className="degradado-marca absolute right-0 top-0 grid min-w-[1.15rem] animate-in zoom-in place-items-center rounded-full px-1 font-mono text-[0.62rem] font-bold text-white">
                  {unidades}
                </span>
              )}
            </button>
          </div>
        </div>

        <div className="absolute inset-x-0 bottom-[-1px] h-0.5 overflow-hidden" aria-hidden="true">
          <div ref={barra} className="h-full origin-left bg-gradient-to-r from-[#b51ec0] to-[#7c5cf5]" style={{ transform: 'scaleX(0)' }} />
        </div>

        {seccion && <PanelMega key={seccion.id} seccion={seccion} indice={menu.indexOf(seccion)} alCerrar={() => setAbierta(null)} />}
      </header>
    </>
  );
}
