'use client';

// Pie de la tienda: franja de garantías con la valoración, columnas de enlaces, boletín,
// medios de pago y una cinta con los precios del catálogo.

import Link from 'next/link';
import { Camera, MessageCircle, Music2, Play } from 'lucide-react';
import { formatearSoles } from '../../lib/formato';
import { useCatalogoTienda } from '../../context/CatalogoTiendaContext';
import { CONTACTO } from '../../mocks/tienda.mock';
import { Boletin } from './Boletin';
import { Logo } from './Cabecera';
import { Estrellas } from './Estrellas';

const GARANTIAS = [
  ['Stock real', 'El mismo inventario que la caja'],
  ['Garantía por escrito', 'Seis meses por defecto de fábrica'],
  ['Recojo el mismo día', 'Sin costo en tienda'],
  ['Atención en persona', 'Te ayudamos a elegir'],
];

const COLUMNAS = [
  {
    titulo: 'Ayuda',
    enlaces: [
      { texto: 'Asistente de compra', href: '/#asistente' },
      { texto: 'Compra con respaldo', href: '/#respaldo' },
      { texto: 'Guías', href: '/#guias' },
      { texto: 'Preguntas frecuentes', href: '/#preguntas' },
      { texto: 'Opiniones', href: '/#opiniones' },
    ],
  },
  {
    titulo: 'TecniFix',
    enlaces: [
      { texto: 'Quién te atiende', href: '/#responsable' },
      { texto: 'Marca propia', href: '/#propios' },
      { texto: 'Reciclaje', href: '/#apoyo' },
      { texto: 'Acceso del personal', href: '/login' },
    ],
  },
];

const PAGOS = ['Efectivo', 'Yape', 'Tarjeta', 'Boleta', 'Factura'];
const REDES = [
  ['Instagram', Camera],
  ['TikTok', Music2],
  ['YouTube', Play],
  ['WhatsApp', MessageCircle],
];

export function PieTienda() {
  const { categorias, productos, demo } = useCatalogoTienda();
  const precios = productos.slice(0, 12);
  const enlacesTienda = categorias.map((c) => ({ texto: c.nombre, href: `/catalogo?categoria=${c.slug}` }));
  const columnas = [{ titulo: 'Tienda', enlaces: [{ texto: 'Ver catálogo', href: '/catalogo' }, ...enlacesTienda] }, ...COLUMNAS];
  return (
    <footer className="th-rejilla relative overflow-hidden border-t border-white/[0.06] bg-[#050409] pt-10">
      <div className="th-ancho">
        {demo && <div className="grid gap-5 border-b border-white/[0.08] pb-8 sm:grid-cols-2 lg:grid-cols-[repeat(4,1fr)_auto]">
          {GARANTIAS.map(([titulo, detalle]) => (
            <p key={titulo} className="flex gap-3">
              <span className="mt-1.5 size-1.5 shrink-0 rotate-45 bg-[#d9b46a]" aria-hidden="true" />
              <span>
                <span className="block text-sm font-semibold text-white">{titulo}</span>
                <span className="block text-xs text-muted-foreground">{detalle}</span>
              </span>
            </p>
          ))}
          <div className="th-caja !rounded-xl px-4 py-3 text-center">
            <p className="flex items-center justify-center gap-2 text-sm font-semibold text-white">
              <Estrellas valor={4.8} /> 4,8/5
            </p>
            <p className="text-xs text-muted-foreground">126 reseñas</p>
          </div>
        </div>}

        <div className="grid gap-10 py-12 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1.5fr]">
          <div className="flex flex-col gap-4">
            <Logo />
            <p className="max-w-[30ch] font-display text-lg leading-snug text-white">Tu equipo. Tu repuesto. Hoy mismo.</p>
            <p className="max-w-[34ch] text-sm leading-relaxed text-muted-foreground">
              Repuestos y accesorios tecnológicos con stock real, comprobante electrónico y asesoría para elegir bien.
            </p>
            {demo && <p className="text-sm text-white/85">
              {CONTACTO.telefono}
              <br />
              {CONTACTO.correo}
            </p>}
          </div>
          {columnas.map((col) => (
            <nav key={col.titulo} aria-label={col.titulo}>
              <p className="font-mono text-[0.62rem] uppercase tracking-[0.22em] text-[#d9b46a]">{col.titulo}</p>
              <ul className="mt-4 flex flex-col gap-2.5">
                {col.enlaces.map((e) => (
                  <li key={e.href}>
                    <Link href={e.href} className="inline-block text-sm text-white/75 transition-all hover:translate-x-1 hover:text-white">
                      {e.texto}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
          <div className="th-caja th-esquinas flex flex-col gap-3 self-start p-6">
            <p className="font-display text-xl font-semibold uppercase leading-tight text-white">Saber cuida. Tu equipo lo nota.</p>
            <p className="text-sm text-muted-foreground">Consejos y novedades en tu correo.</p>
            {demo ? <Boletin apilado /> : <p className="text-sm text-muted-foreground">Inscripciones aún no disponibles.</p>}
            {demo && <ul className="mt-1 flex gap-2" aria-label="Redes (próximamente)">
              {REDES.map(([nombre, Icono]) => (
                <li key={nombre} title={`${nombre}: próximamente`} className="grid size-9 place-items-center rounded-full border border-[#d9b46a]/45 text-[#d9b46a]">
                  <Icono className="size-4" aria-hidden="true" />
                  <span className="sr-only">{nombre}</span>
                </li>
              ))}
            </ul>}
          </div>
        </div>

        {demo && <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-white/[0.08] py-5 text-sm text-white/75">
          <span className="font-mono text-[0.6rem] uppercase tracking-[0.2em] text-muted-foreground">Aceptamos</span>
          {PAGOS.map((p) => (
            <span key={p}>{p}</span>
          ))}
        </div>}
        <div className="relative h-px bg-gradient-to-r from-[#d9b46a]/60 via-primary/40 to-[#d9b46a]/60" aria-hidden="true">
          <span className="absolute left-1/2 top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rotate-45 border border-[#d9b46a] bg-[#050409]" />
        </div>
        <div className="flex flex-col gap-2 py-6 text-xs text-muted-foreground sm:flex-row sm:justify-between">
          <p>© 2026 TecniFix · Proyecto de Desarrollo de Aplicaciones Web Avanzado · Tecsup</p>
          <p>Fotos de Unsplash</p>
        </div>
      </div>

      {precios.length > 0 && <div className="flex items-stretch border-t border-white/[0.08] bg-black/60 pb-20 lg:pb-16">
        <p className="hidden shrink-0 items-center border-r border-white/[0.08] px-5 font-mono text-[0.6rem] uppercase tracking-[0.2em] text-muted-foreground sm:flex">
          Precios de hoy
        </p>
        <div className="carril flex flex-1 overflow-hidden">
          <div className="cinta" style={{ animationDuration: '60s' }}>
            {[0, 1].map((copia) => (
              <ul key={copia} className="flex shrink-0 gap-10 px-5" aria-hidden={copia === 1 || undefined}>
                {precios.map((p) => (
                  <li key={p.id} className="flex h-12 items-center gap-2.5 whitespace-nowrap text-xs">
                    <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
                    <span className="text-white/85">{p.nombre}</span>
                    <span className="font-mono text-white">{formatearSoles(p.precio_venta)}</span>
                    {p.precio_anterior && <span className="font-mono text-success">▼ {Math.round((1 - p.precio_venta / p.precio_anterior) * 100)} %</span>}
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>
      </div>}
    </footer>
  );
}
