'use client';

// Tres bloques "humanos" de la portada: el retrato de quien responde (con su certificado),
// el producto destacado con fotos del taller y el programa de apoyo.

import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Check, GraduationCap, HeartHandshake, Mail, MessageSquare, Phone, ShieldCheck, ShoppingBag, Smartphone, Store, Wrench } from 'lucide-react';
import { useCarrito } from '../../../context/CarritoContext';
import { useCatalogoTienda } from '../../../context/CatalogoTiendaContext';
import { formatearSoles } from '../../../lib/formato';
import { cn } from '../../../lib/utils';
import { CONTACTO, TALLER, foto } from '../../../mocks/tienda.mock';
import { Revelar } from '../Revelar';

const AYUDAS = [
  'Qué repuesto le sirve a tu modelo',
  'Dudas sobre instalación y primer encendido',
  'Qué hacer si tu equipo falla después de comprar',
  'Ayuda con tu garantía y tu comprobante',
];

// Retrato en silueta con luz de contorno: se reemplaza por la foto real cuando se tenga.
function Retrato() {
  return (
    <svg viewBox="0 0 400 440" className="size-full" role="img" aria-label="Espacio para la foto de quien atiende en TecniFix">
      <defs>
        <radialGradient id="ret-luz" cx="50%" cy="38%" r="62%">
          <stop offset="0" stopColor="#8e2bc4" stopOpacity="0.6" />
          <stop offset="0.55" stopColor="#3b1260" stopOpacity="0.25" />
          <stop offset="1" stopColor="#07060b" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ret-cuerpo" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1a1422" />
          <stop offset="1" stopColor="#07060b" />
        </linearGradient>
        <linearGradient id="ret-borde" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#d9b46a" />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.08" />
          <stop offset="1" stopColor="#e05ae8" />
        </linearGradient>
      </defs>
      <rect width="400" height="440" fill="#07060b" />
      <rect width="400" height="440" fill="url(#ret-luz)" />
      {[96, 132, 168].map((r) => (
        <circle key={r} cx="200" cy="168" r={r} fill="none" stroke="#ffffff" strokeOpacity="0.05" strokeDasharray="3 7" />
      ))}
      <g fill="url(#ret-cuerpo)" stroke="url(#ret-borde)" strokeWidth="2">
        <path d="M40 442c4-96 52-146 112-160 14-3 24-12 24-26v-18h48v18c0 14 10 23 24 26 60 14 108 64 112 160Z" />
        <path d="M200 74c46 0 74 35 74 86 0 56-34 101-74 101s-74-45-74-101c0-51 28-86 74-86Z" />
      </g>
      <g transform="translate(174 330)">
        <rect width="52" height="52" rx="12" fill="#0c0912" stroke="#d9b46a" />
        <path d="M33 13a10 10 0 0 0-11 13L12 36a4 4 0 0 0 6 6l10-10a10 10 0 0 0 13-12l-7 7-6-1-1-6 7-7Z" fill="none" stroke="#d9b46a" strokeWidth="2" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

export function Responsable() {
  return (
    <section id="responsable" data-seccion="Quién te atiende" style={{ '--estimado': '650px' }} className="th-cerca th-division scroll-mt-16 py-24 lg:py-32">
      <div className="th-ancho grid items-center gap-14 lg:grid-cols-[0.9fr_1.1fr]">
        <Revelar className="th-expandir mx-auto w-full max-w-md">
          <div className="th-caja th-esquinas overflow-hidden p-3">
            <div className="aspect-[10/11] overflow-hidden rounded-2xl">
              <Retrato />
            </div>
            <div className="relative mx-3 -mt-14 mb-2 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-[#0b0a10]/95 px-4 py-3">
              <p>
                <span className="block text-sm font-semibold text-white">Equipo TecniFix</span>
                <span className="block text-xs text-muted-foreground">Atención en mostrador y taller</span>
              </p>
              <p className="flex items-center gap-2 font-mono text-[0.6rem] uppercase tracking-[0.18em] text-white">
                <span className="size-1.5 animate-respirar rounded-full bg-primary" aria-hidden="true" /> Responde en persona
              </p>
            </div>
          </div>
        </Revelar>

        <div className="flex flex-col gap-5">
          <Revelar as="p" className="th-ceja">Quién está detrás</Revelar>
          <Revelar as="h2" retraso={1} className="th-titulo">
            Armamos la tienda que <span className="texto-marca">nosotros buscábamos.</span>
          </Revelar>
          <Revelar as="p" retraso={2} className="th-texto max-w-[56ch]">
            Queríamos un lugar donde el stock sea real, el precio ya incluya IGV y alguien revise si el repuesto sirve antes de cobrar.
            Por eso respondemos nosotros mismos, sin tickets.
          </Revelar>
          <ul className="flex flex-col gap-2.5">
            {AYUDAS.map((a, i) => (
              <Revelar as="li" key={a} retraso={i + 2} className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-white/[0.02] px-4 py-3 text-sm text-white/90">
                <Check className="size-4 shrink-0 text-accent-foreground" aria-hidden="true" /> {a}
              </Revelar>
            ))}
          </ul>
          <Revelar as="p" retraso={3} className="flex items-center gap-2.5 text-sm text-[#d9b46a]">
            <GraduationCap className="size-5" aria-hidden="true" /> Proyecto de Desarrollo de Aplicaciones Web Avanzado · Tecsup 2026
          </Revelar>
          <Revelar retraso={4} className="flex flex-wrap gap-3">
            <Link href="/#respaldo" className="th-boton th-boton-chico !h-11">
              Nuestros compromisos <ArrowRight className="th-flecha size-4" aria-hidden="true" />
            </Link>
            <button type="button" onClick={() => window.dispatchEvent(new Event('tecnifix:abrir-chat'))} className="th-boton-borde th-boton-chico !h-11">
              <MessageSquare className="size-4" aria-hidden="true" /> Escribir mensaje
            </button>
          </Revelar>
          <Revelar as="p" retraso={5} className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/85">
            <span className="flex items-center gap-2"><Phone className="size-4 text-primary" aria-hidden="true" /> {CONTACTO.telefono}</span>
            <span className="flex items-center gap-2"><Mail className="size-4 text-primary" aria-hidden="true" /> {CONTACTO.correo}</span>
          </Revelar>
        </div>
      </div>
    </section>
  );
}

const RASGOS = [
  { icono: Wrench, texto: '64 puntas para celular, laptop y consola' },
  { icono: ShieldCheck, texto: 'Puntas de acero que no se barren' },
  { icono: Smartphone, texto: 'Incluye púas y ventosa para pantallas' },
  { icono: Store, texto: 'Pruébalo en el mostrador antes de llevarlo' },
];

const ABANICO = [
  { slug: 'kit-mantenimiento-pc', clase: 'left-[2%] top-[14%] -rotate-[9deg] group-hover:-translate-x-5 group-hover:-rotate-[15deg]' },
  { slug: 'memoria-ram-ddr4-16gb', clase: 'right-[2%] top-[16%] rotate-[9deg] group-hover:translate-x-5 group-hover:rotate-[15deg]' },
  { slug: 'kit-destornilladores-64', clase: 'left-[22%] top-[6%] z-10 group-hover:-translate-y-4' },
];

export function KitDestacado() {
  const { agregar } = useCarrito();
  const { productoDelDiseno } = useCatalogoTienda();
  const kit = productoDelDiseno('kit-destornilladores-64');
  if (!kit) return null;
  const abanico = ABANICO.map((pieza) => ({ ...pieza, producto: productoDelDiseno(pieza.slug) })).filter((pieza) => pieza.producto);

  return (
    <section id="kit" data-seccion="El kit" style={{ '--estimado': '875px' }} className="th-cerca th-rejilla th-division py-24 lg:py-32">
      <div className="th-ancho grid items-center gap-14 lg:grid-cols-2">
        <Revelar className="th-expandir">
          <div className="group relative mx-auto aspect-[5/4] w-full max-w-xl">
            <span className="absolute -inset-[8%] bg-[radial-gradient(closest-side,hsl(var(--primary)/0.3),transparent)]" aria-hidden="true" />
            {abanico.map(({ slug, clase, producto }) => (
              <Link
                key={slug}
                href={`/catalogo/${producto.slug}`}
                className={cn('absolute aspect-[3/4] w-[54%] overflow-hidden rounded-3xl border border-white/10 bg-black shadow-[0_30px_70px_-20px_rgb(0_0_0/0.9)] transition-transform duration-700 [transition-timing-function:cubic-bezier(0.2,0.8,0.2,1)]', clase)}
                aria-label={producto.nombre}
              >
                <Image src={producto.imagenes[0]} alt="" fill sizes="(min-width: 1024px) 20rem, 50vw" className="object-cover" />
              </Link>
            ))}
          </div>
        </Revelar>

        <div className="flex flex-col gap-5">
          <Revelar as="p" className="th-ceja">El kit del taller</Revelar>
          <Revelar as="h2" retraso={1} className="th-titulo">
            ¿Lo reparas tú <span className="texto-marca">o lo traes al taller?</span>
          </Revelar>
          <Revelar as="p" retraso={2} className="th-texto max-w-[52ch]">
            El mismo juego de herramientas que usamos para abrir equipos todos los días, en un estuche que entra en la mochila.
          </Revelar>
          <ul className="grid gap-3 sm:grid-cols-2">
            {RASGOS.map(({ icono: Icono, texto }, i) => (
              <Revelar as="li" key={texto} retraso={i + 2} className="flex items-start gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4 text-sm text-white/90">
                <Icono className="size-4 shrink-0 text-accent-foreground" aria-hidden="true" /> {texto}
              </Revelar>
            ))}
          </ul>
          <Revelar as="p" retraso={3} className="font-display text-3xl font-light text-white">{formatearSoles(kit.precio_venta)}</Revelar>
          <Revelar retraso={4} className="flex flex-wrap gap-3">
            <button type="button" onClick={() => agregar(kit)} className="th-boton">
              <ShoppingBag className="size-4" aria-hidden="true" /> Agregar al carrito
            </button>
            <Link href={`/catalogo/${kit.slug}`} className="th-boton-borde">
              Ver el kit <ArrowRight className="th-flecha size-4" aria-hidden="true" />
            </Link>
          </Revelar>
        </div>
      </div>

      <div className="th-ancho mt-16">
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {TALLER.map((src, i) => (
            <Revelar as="li" key={src} retraso={i} className="th-expandir group relative aspect-[4/3] overflow-hidden rounded-2xl border border-white/[0.08]">
              <Image src={src} alt="" fill sizes="(min-width: 640px) 22vw, 45vw" className="object-cover transition-transform duration-700 group-hover:scale-110" />
            </Revelar>
          ))}
        </ul>
        <p className="mt-4 text-center font-mono text-[0.65rem] uppercase tracking-[0.2em] text-muted-foreground">Así se trabaja en el taller (fotos de referencia)</p>
      </div>
    </section>
  );
}

export function Apoyo() {
  const { hrefCategoria } = useCatalogoTienda();
  return (
    <section id="apoyo" data-seccion="Apoyo" style={{ '--estimado': '463px' }} className="th-cerca th-division py-24">
      <div className="th-ancho">
        <Revelar className="th-expandir">
          <div
            className="th-caja th-esquinas grid overflow-hidden lg:grid-cols-[1fr_1.1fr]"
            style={{ background: 'radial-gradient(60% 90% at 100% 0%, hsl(var(--primary) / 0.24), transparent), #0b0a10' }}
          >
            <div className="group relative min-h-[22rem] overflow-hidden">
              <Image src={foto('photo-1769085794153-54fd3d57efaf')} alt="" fill sizes="(min-width: 1024px) 45vw, 92vw" className="object-cover transition-transform duration-1000 group-hover:scale-110" />
            </div>
            <div className="flex flex-col justify-center gap-4 p-8 lg:p-12">
              <p className="flex items-center gap-4">
                <span className="degradado-marca grid size-12 place-items-center rounded-full text-white shadow-brillo">
                  <HeartHandshake className="size-5" aria-hidden="true" />
                </span>
                <span className="th-ceja">Reciclaje electrónico</span>
              </p>
              <h2 className="th-titulo !text-[clamp(1.9rem,3.2vw,3rem)]">
                Un equipo mejor para ti. <span className="texto-marca">Menos basura para todos.</span>
              </h2>
              <p className="th-texto">
                Por cada repuesto instalado en tienda separamos S/ 1 para llevar las piezas viejas a un punto de reciclaje.
              </p>
              <ul className="flex flex-col gap-2 text-sm text-white/90">
                <li className="flex items-center gap-2.5"><Check className="size-4 text-accent-foreground" aria-hidden="true" /> Recibimos tu pieza antigua sin costo</li>
                <li className="flex items-center gap-2.5"><Check className="size-4 text-accent-foreground" aria-hidden="true" /> Baterías y pantallas van aparte, por seguridad</li>
              </ul>
              <Link href={hrefCategoria('repuestos')} className="th-boton-borde th-boton-chico mt-2 w-fit">
                Ver repuestos <ArrowRight className="th-flecha size-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </Revelar>
      </div>
    </section>
  );
}
