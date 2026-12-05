// Portada: título metálico con reflector, llamadas a la acción y, de fondo, la bóveda que
// se abre y lleva a la sala de productos (boveda/). Sin gráficos o en celular se usa la
// versión dibujada (EscenaBoveda).

'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, BadgeCheck, Receipt, Store, Search } from 'lucide-react';
import { useCatalogoTienda } from '../../../context/CatalogoTiendaContext';
import { cn } from '../../../lib/utils';
import { Estrellas } from '../Estrellas';
import { BovedaHero } from '../boveda/BovedaHero';
import { EscenaBoveda } from './EscenaBoveda';

const ESCENA = [
  { slug: 'mouse-inalambrico-silencioso', etiqueta: 'Periférico', clase: 'left-[2%] top-[30%] w-[30%]', retraso: '0s' },
  { slug: 'audifonos-bluetooth-anc', etiqueta: 'Audio', clase: 'left-[34%] top-[6%] w-[34%]', retraso: '-2s', grande: true },
  { slug: 'ssd-portatil-1tb', etiqueta: 'Almacenamiento', clase: 'right-[2%] top-[34%] w-[30%]', retraso: '-4s' },
];

const CONFIANZA = [
  { icono: Receipt, texto: 'Boleta o factura electrónica' },
  { icono: BadgeCheck, texto: 'Garantía de 6 meses' },
  { icono: Store, texto: 'Recojo el mismo día' },
];

function ProductoEnEscena({ producto, etiqueta, clase, retraso, grande }) {
  return (
    <Link
      href={`/catalogo/${producto.slug}`}
      className={cn('group absolute flex flex-col items-center', clase)}
      aria-label={`${producto.nombre}, ${etiqueta}`}
    >
      <span className="relative block w-full">
        <span className="pedestal -bottom-[22%]" aria-hidden="true" />
        <span className="flotar relative block w-full" style={{ animationDelay: retraso }}>
          <span
            className={cn(
              'relative block aspect-square w-full overflow-hidden rounded-[1.6rem] border border-white/10 bg-black shadow-[0_30px_80px_-20px_hsl(var(--brillo)/0.55)] transition-all duration-700 group-hover:border-primary/60 group-hover:shadow-[0_30px_90px_-10px_hsl(var(--brillo)/0.9)]',
              grande && 'rounded-[2rem]',
            )}
          >
            <Image
              src={producto.imagenes[0]}
              alt=""
              fill
              priority
              sizes="(min-width: 1024px) 18rem, 33vw"
              className="object-cover transition-transform duration-1000 group-hover:scale-110"
            />
            <span className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" aria-hidden="true" />
          </span>
        </span>
      </span>
      <span className="mt-[20%] flex flex-col items-center gap-1 text-center">
        <span className="h-6 w-px bg-gradient-to-b from-transparent to-primary/80" aria-hidden="true" />
        <span className="font-mono text-[0.6rem] uppercase tracking-[0.2em] text-accent-foreground sm:text-[0.66rem]">{etiqueta}</span>
        <span className="hidden font-display text-sm font-semibold text-white sm:block">{producto.nombre}</span>
      </span>
    </Link>
  );
}

export function Hero() {
  const { demo, productos, productoPorSlug, categoriaPorId } = useCatalogoTienda();
  const disponibles = productos.filter((producto) => producto.stock > 0);
  return (
    <section className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(55%_75%_at_75%_45%,hsl(var(--primary)/0.2),transparent_70%)]" aria-hidden="true" />

      <div className="th-ancho grid min-h-[calc(100dvh-9.5rem)] items-center gap-10 pb-8 pt-5 lg:grid-cols-[1fr_1.1fr]">
        {/* El texto queda por encima de la escena 3D */}
        <div className="relative z-10 flex flex-col items-start gap-[min(1.35rem,1.9vh)]">
          <p className="etiqueta inline-flex w-fit animate-aparecer items-center gap-2.5 rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-[0.66rem]">
            <span className="size-1.5 animate-respirar rounded-full bg-primary" aria-hidden="true" />
            TecniFix · Repuestos y accesorios
          </p>

          <h1 className="th-reflejo font-display text-[clamp(2.5rem,min(4.3vw,7.6vh),4.1rem)] font-semibold uppercase leading-[1.03] tracking-[-0.03em] text-white">
            {['Tu equipo.', 'Tu repuesto.', demo ? 'Hoy mismo.' : 'TecniFix.'].map((linea, i) => (
              <span key={linea} className="block animate-aparecer" style={{ animationDelay: `${150 + i * 140}ms` }}>
                <span className={cn('inline-block', i === 2 ? 'texto-marca' : 'th-metal')} style={{ '--orden': i * 3 }}>
                  {linea}
                </span>{' '}
              </span>
            ))}
          </h1>

          <p className="flex animate-aparecer items-center gap-3 font-display text-lg text-[#dcb4f2] sm:text-[1.3rem]" style={{ animationDelay: '600ms' }}>
            <span className="h-px w-8 bg-[#dcb4f2]/60" aria-hidden="true" />
            Stock real, actualizado en cada venta.
          </p>

          <p className="th-texto max-w-[52ch] animate-aparecer !text-[1.08rem]" style={{ animationDelay: '700ms' }}>
            Consulta las existencias, elige tus productos y reserva para recoger en tienda.
          </p>

          <div className="flex animate-aparecer flex-wrap gap-3" style={{ animationDelay: '800ms' }}>
            <Link
              href="#asistente"
              className="th-boton"
            >
              Encontrar mi repuesto <ArrowRight className="th-flecha size-4" aria-hidden="true" />
            </Link>
            <Link
              href="/catalogo"
              className="th-boton-borde"
            >
              <Search className="size-4 text-accent-foreground" aria-hidden="true" /> Ver catálogo
            </Link>
          </div>

          {demo && <div className="animate-aparecer" style={{ animationDelay: '900ms' }}>
            <Estrellas valor={4.8} className="text-white" tamano="size-4" />
            <span className="ml-3 text-sm text-muted-foreground">
              <strong className="text-white">4,8/5</strong> en 126 reseñas
            </span>
          </div>}

          {demo && <ul className="flex animate-aparecer flex-wrap gap-2" style={{ animationDelay: '1000ms' }}>
            {CONFIANZA.map(({ icono: Icono, texto }) => (
              <li key={texto} className="th-pildora">
                <Icono className="size-4 text-accent-foreground" aria-hidden="true" />
                {texto}
              </li>
            ))}
          </ul>}
        </div>

        <div>
          <BovedaHero
            simple={
              <EscenaBoveda className="mx-auto aspect-[1.15/1] w-full max-w-[44rem]">
                <svg viewBox="0 0 200 200" className="absolute left-1/2 top-[2%] w-[62%] -translate-x-1/2 opacity-70" aria-hidden="true">
                  <defs>
                    <linearGradient id="hex-borde" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0" stopColor="hsl(296 80% 62%)" />
                      <stop offset="1" stopColor="hsl(279 70% 55%)" stopOpacity="0.2" />
                    </linearGradient>
                  </defs>
                  <polygon points="100,6 182,53 182,147 100,194 18,147 18,53" fill="hsl(296 73% 44% / 0.06)" stroke="url(#hex-borde)" strokeWidth="1.2" />
                </svg>
                {ESCENA.map((item, i) => {
                  const producto = demo ? productoPorSlug(item.slug) : disponibles[i];
                  return producto && <ProductoEnEscena
                    key={producto.id}
                    {...item}
                    producto={producto}
                    etiqueta={demo ? item.etiqueta : categoriaPorId(producto.categoria_id)?.nombre ?? producto.sku}
                  />;
                })}
              </EscenaBoveda>
            }
          />
        </div>
      </div>
    </section>
  );
}
