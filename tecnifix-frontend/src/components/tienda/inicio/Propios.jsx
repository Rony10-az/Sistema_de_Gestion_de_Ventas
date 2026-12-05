'use client';

// "Lo que solo encuentras en TecniFix": mosaico de tarjetas que se expanden al aparecer,
// una con video, cada una con su precio.

import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { useCatalogoTienda } from '../../../context/CatalogoTiendaContext';
import { formatearSoles } from '../../../lib/formato';
import { cn } from '../../../lib/utils';
import { foto } from '../../../mocks/tienda.mock';
import { VideoFondo } from '../movimiento/Efectos';
import { Revelar } from '../Revelar';

const TARJETAS = [
  { slug: 'kit-destornilladores-64', chip: 'Marca propia', alto: 'min-h-[19rem]' },
  { slug: 'kit-mantenimiento-pc', chip: 'Marca propia', alto: 'min-h-[19rem]' },
  { slug: 'memoria-ram-ddr4-16gb', chip: 'Con instalación', alto: 'min-h-[16rem]' },
  { slug: 'ssd-portatil-1tb', chip: 'Respaldo', alto: 'min-h-[16rem]' },
];

const Pie = ({ precio, texto = 'Descubrir' }) => (
  <span className="mt-1 flex items-center gap-4">
    <span className="font-display text-xl text-white">{precio}</span>
    <span className="inline-flex items-center gap-2 font-display text-[0.7rem] font-bold uppercase tracking-[0.1em] text-white">
      {texto} <ArrowRight className="th-flecha size-4 text-accent-foreground" aria-hidden="true" />
    </span>
  </span>
);

export function Propios() {
  const { productoDelDiseno, hrefCategoria } = useCatalogoTienda();
  return (
    <section id="propios" data-seccion="Marca propia" style={{ '--estimado': '815px' }} className="th-cerca th-rejilla th-division scroll-mt-16 py-24 lg:py-32">
      <div className="th-ancho">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-col gap-5">
            <Revelar as="p" className="th-ceja">Hecho en nuestro taller</Revelar>
            <Revelar as="h2" retraso={1} className="th-titulo">
              Lo que solo encuentras <span className="texto-marca">en TecniFix.</span>
            </Revelar>
            <Revelar as="p" retraso={2} className="th-texto max-w-[56ch]">
              Armamos nuestros propios kits con lo que usamos todos los días en el mostrador de reparación.
            </Revelar>
          </div>
          <Revelar retraso={3} className="shrink-0">
            <Link href={hrefCategoria('herramientas')} className="th-boton-borde">
              Ver herramientas <ArrowRight className="th-flecha size-4" aria-hidden="true" />
            </Link>
          </Revelar>
        </div>

        <div className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          <Revelar className="th-expandir md:col-span-2 lg:col-span-1 lg:row-span-2">
            <Link href={hrefCategoria('almacenamiento')} className="th-caja th-esquinas th-elevable group relative flex h-full min-h-[34rem] flex-col justify-end overflow-hidden p-7">
              <VideoFondo nombre="circuito" className="absolute inset-0 size-full object-cover transition-transform duration-1000 group-hover:scale-110" />
              <span className="absolute inset-0 bg-gradient-to-t from-black via-black/45 to-transparent" aria-hidden="true" />
              <span className="absolute right-6 top-6 flex items-center gap-2 rounded-full border border-white/15 bg-black/70 px-3 py-1.5 font-mono text-[0.6rem] font-bold uppercase tracking-[0.18em] text-white">
                <span className="size-1.5 animate-respirar rounded-full bg-primary" aria-hidden="true" /> En video
              </span>
              <span className="relative flex flex-col gap-3">
                <span className="th-chip-oro">Servicio del taller</span>
                <span className="font-display text-[2rem] font-light leading-tight text-white">Instalación gratis de SSD y RAM</span>
                <span className="max-w-[40ch] text-sm leading-relaxed text-white/80">
                  Compra tu SSD o tu memoria en tienda y la instalamos en el momento. Te devolvemos el equipo probado.
                </span>
                <Pie precio="S/ 0" texto="Ver memorias" />
              </span>
            </Link>
          </Revelar>

          {TARJETAS.map(({ slug, chip, alto }, i) => {
            const k = productoDelDiseno(slug);
            if (!k) return null;
            return (
              <Revelar key={slug} retraso={i + 1} className="th-expandir">
                <Link href={`/catalogo/${k.slug}`} className={cn('th-caja th-esquinas th-elevable group relative flex h-full flex-col justify-end overflow-hidden p-6', alto)}>
                  <Image
                    src={i === 0 ? foto('photo-1597138804456-e7dca7f59d54') : k.imagenes[0]}
                    alt=""
                    fill
                    sizes="(min-width: 1024px) 30vw, (min-width: 768px) 45vw, 92vw"
                    className="object-cover opacity-75 transition-[transform,opacity] duration-700 group-hover:scale-110 group-hover:opacity-100"
                  />
                  <span className="absolute inset-0 bg-gradient-to-t from-black via-black/60 to-transparent" aria-hidden="true" />
                  <span className="relative flex flex-col gap-2.5">
                    <span className="th-chip-oro">{chip}</span>
                    <span className="font-display text-xl leading-tight text-white">{k.nombre}</span>
                    <span className="max-h-0 overflow-hidden text-sm leading-relaxed text-white/80 opacity-0 transition-all duration-500 group-hover:max-h-16 group-hover:opacity-100 group-focus-visible:max-h-16 group-focus-visible:opacity-100 max-lg:max-h-16 max-lg:opacity-100">
                      {k.resumen}
                    </span>
                    <Pie precio={formatearSoles(k.precio_venta)} />
                  </span>
                </Link>
              </Revelar>
            );
          })}
        </div>
      </div>
    </section>
  );
}
