'use client';

// Elementos fijos de la tienda (como en hodl.swiss):
// - Izquierda: redes y pestaña vertical "Boletín". Derecha: pestaña de beneficio.
// - Abajo: chat, sello giratorio y rombos que marcan en qué sección estás.
// Si en la ficha aparece la barra de compra (--barra-compra) o hay barra de celular
// (--dock), los de abajo suben.

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Camera, Gift, Mail, MessageCircle, Music2, Play, ShieldCheck, X } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '../../lib/utils';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '../ui/sheet';
import { Boletin } from './Boletin';
import { Chat } from './Chat';
import { DEMO_TIENDA } from '../../services/tienda.service';
import { irA } from './movimiento/Navegacion';

const REDES = [
  { nombre: 'Facebook', icono: () => <span className="font-display text-base font-bold leading-none">f</span> },
  { nombre: 'Instagram', icono: Camera },
  { nombre: 'TikTok', icono: Music2 },
  { nombre: 'YouTube', icono: Play },
];

const abajo = 'bottom-[calc(1.1rem+var(--barra-compra,0px)+var(--dock,0px))] transition-[bottom] duration-500';

// Cada panel tiene su lado fijo: son dos ventanas separadas.
const PANELES = [
  { id: 'boletin', lado: 'left', icono: Mail, titulo: 'Un correo útil, sin relleno', texto: 'Guías cortas de mantenimiento y avisos de ofertas. Puedes salirte cuando quieras.' },
  { id: 'beneficio', lado: 'right', icono: Gift, titulo: 'Trae a un amigo y gana S/ 5', texto: 'Cuando tu amigo recoja su primer pedido, ambos reciben S/ 5 de descuento.' },
];

function Laterales() {
  const [panel, setPanel] = useState(null); // 'boletin' | 'beneficio'

  const pestana =
    'rounded-full border border-white/10 bg-black/85 px-1.5 py-3.5 font-mono text-[0.6rem] font-bold uppercase tracking-[0.2em] text-white [writing-mode:vertical-rl] transition-colors hover:border-primary/70 hover:bg-[#150a1c]';

  return (
    <>
      <aside className="fixed left-2 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-center gap-1 xl:flex" aria-label="Redes y boletín">
        {REDES.map(({ nombre, icono: Icono }) => (
          <button
            key={nombre}
            type="button"
            onClick={() => toast.info(`Pronto estaremos en ${nombre}`)}
            className="grid size-8 place-items-center rounded-full text-white/90 transition-all hover:translate-x-1 hover:bg-white/[0.07] hover:text-white"
            aria-label={nombre}
          >
            <Icono className="size-4" aria-hidden="true" />
          </button>
        ))}
        <span className="my-1 h-4 w-px bg-white/15" aria-hidden="true" />
        <button type="button" onClick={() => setPanel('boletin')} className={cn(pestana, 'rotate-180')}>
          Boletín
        </button>
      </aside>

      <button
        type="button"
        onClick={() => setPanel('beneficio')}
        className="fixed right-0 top-1/2 z-30 hidden -translate-y-1/2 rotate-180 rounded-r-xl border border-l-0 border-white/10 bg-black/90 px-2 py-4 text-[0.8rem] font-semibold text-white [writing-mode:vertical-rl] transition-[padding,border-color] hover:border-primary/70 hover:px-3 lg:block"
      >
        Gana S/ 5
      </button>

      {PANELES.map((x) => (
        <Sheet key={x.id} open={panel === x.id} onOpenChange={(v) => !v && setPanel(null)}>
          <SheetContent side={x.lado} className="flex w-[24rem] max-w-[92vw] flex-col justify-center gap-5 border-white/10 bg-[#07060b] p-8">
            <span className="grid size-14 place-items-center rounded-2xl border border-primary/40 bg-primary/10 text-accent-foreground">
              <x.icono className="size-6" aria-hidden="true" />
            </span>
            <SheetTitle className="font-display text-3xl font-light text-white">{x.titulo}</SheetTitle>
            <SheetDescription className="text-base leading-relaxed text-muted-foreground">{x.texto}</SheetDescription>
            <Boletin apilado />
          </SheetContent>
        </Sheet>
      ))}
    </>
  );
}

function Rombos() {
  const pathname = usePathname();
  const [secciones, setSecciones] = useState([]);
  const [actual, setActual] = useState(-1);

  useEffect(() => {
    let observador;
    const id = setTimeout(() => {
      const lista = [...document.querySelectorAll('[data-seccion]')];
      setSecciones(lista.map((el) => ({ el, nombre: el.dataset.seccion })));
      setActual(-1);
      if (!lista.length) return;
      // La sección actual es la que cruza el centro de la pantalla.
      observador = new IntersectionObserver(
        (cambios) => cambios.forEach((c) => c.isIntersecting && setActual(lista.indexOf(c.target))),
        { rootMargin: '-50% 0px -50% 0px' },
      );
      lista.forEach((el) => observador.observe(el));
    }, 350);
    return () => {
      clearTimeout(id);
      observador?.disconnect();
    };
  }, [pathname]);

  if (secciones.length < 3) return null;
  return (
    <nav
      aria-label="Secciones de la página"
      className={cn(
        'fixed left-1/2 z-30 hidden -translate-x-1/2 items-center gap-1.5 rounded-full border border-white/[0.08] bg-[#060609]/90 px-3.5 py-2 shadow-[0_16px_40px_-18px_rgb(0_0_0/0.9)] lg:flex',
        abajo,
        actual <= 0 ? 'pointer-events-none opacity-0' : 'opacity-100', // en la portada no estorba
      )}
    >
      {secciones.map((s, i) => (
        <button
          key={s.nombre}
          type="button"
          onClick={() => irA(s.el)}
          className="group relative grid size-4 place-items-center"
          aria-label={`Ir a ${s.nombre}`}
          aria-current={i === actual ? 'true' : undefined}
        >
          <span
            className={cn(
              'block size-1.5 rotate-45 border transition-all duration-300',
              i === actual ? 'scale-[1.7] border-transparent bg-[#d62fd0] shadow-[0_0_10px_#d62fd0]' : 'border-white/45 group-hover:border-white group-hover:bg-white/60',
            )}
          />
          <span className="pointer-events-none absolute bottom-6 whitespace-nowrap rounded-md border border-white/10 bg-black px-2 py-1 text-[0.65rem] text-white opacity-0 transition-opacity group-hover:opacity-100">
            {s.nombre}
          </span>
        </button>
      ))}
    </nav>
  );
}

function Sello() {
  const texto = 'COMPRA CON RESPALDO · STOCK REAL · TECNIFIX · ';
  return (
    <Link
      href="/#respaldo"
      className="relative grid size-14 place-items-center rounded-full bg-black/75 shadow-[0_10px_30px_-8px_hsl(var(--brillo)/0.8)] transition-transform hover:scale-110 sm:size-[4.25rem]"
      aria-label="Compra con respaldo: ver nuestros compromisos"
    >
      <span className="girar-lento absolute inset-0 block" style={{ animationDuration: '18s' }}>
      <svg viewBox="0 0 100 100" className="size-full" aria-hidden="true">
        <defs>
          <path id="sello-circulo" d="M50,50 m-38,0 a38,38 0 1,1 76,0 a38,38 0 1,1 -76,0" />
        </defs>
        <circle cx="50" cy="50" r="48" fill="none" stroke="#d9b46a" strokeWidth="2" />
        <text fontFamily="ui-monospace, monospace" fontSize="8.6" fontWeight="700" letterSpacing="1.4" fill="#f3dfae">
          <textPath href="#sello-circulo">{texto}</textPath>
        </text>
      </svg>
      </span>
      <span className="degradado-marca grid size-8 place-items-center rounded-full shadow-brillo">
        <ShieldCheck className="size-4 text-white" aria-hidden="true" />
      </span>
    </Link>
  );
}

export function Flotantes() {
  const [chat, setChat] = useState(false);

  // Otros bloques de la página pueden pedir que se abra el chat.
  useEffect(() => {
    const abrir = () => setChat(true);
    window.addEventListener('tecnifix:abrir-chat', abrir);
    return () => window.removeEventListener('tecnifix:abrir-chat', abrir);
  }, []);

  return (
    <>
      {DEMO_TIENDA && <Laterales />}
      <Rombos />
      <div className={cn('fixed left-3 z-40 md:left-4', abajo)}>
        {chat && DEMO_TIENDA && <Chat alCerrar={() => setChat(false)} />}
        {chat && !DEMO_TIENDA && (
          <div className="mb-3 grid max-w-[calc(100vw-2rem)] gap-3 rounded-2xl border border-white/15 bg-[#08070d] p-4 text-white sm:w-72">
            <p className="font-semibold">Ayuda de la tienda</p>
            <p className="text-sm text-muted-foreground">El chat en línea aún no está disponible.</p>
            <Link href="/#preguntas" onClick={() => setChat(false)} className="text-sm underline">Cómo reservar</Link>
            <Link href="/#responsable" onClick={() => setChat(false)} className="text-sm underline">Contacto y horario</Link>
          </div>
        )}
        <button
          type="button"
          onClick={() => setChat((v) => !v)}
          aria-expanded={chat}
          aria-label={chat ? 'Cerrar ayuda de la tienda' : 'Abrir ayuda de la tienda'}
          className="degradado-marca relative grid size-14 place-items-center rounded-full text-white shadow-brillo-fuerte transition-transform hover:scale-105 active:scale-95"
        >
          {!chat && <span className="absolute inset-0 animate-ping rounded-full bg-primary/40 [animation-duration:2.6s] [animation-iteration-count:3]" aria-hidden="true" />}
          {chat ? <X className="relative size-6" aria-hidden="true" /> : <MessageCircle className="relative size-6" aria-hidden="true" />}
        </button>
      </div>
      <div className={cn('fixed right-3 z-40 md:right-4', abajo)}>
        <Sello />
      </div>
    </>
  );
}
