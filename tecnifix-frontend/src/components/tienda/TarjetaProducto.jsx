'use client';

// Tarjeta de producto. Mientras llega la foto muestra un brillo de carga; al pasar el
// mouse se eleva, las esquinas se cierran y la foto se acerca. Muestra el stock real.

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { ArrowRight, Plus } from 'lucide-react';
import { useCarrito } from '../../context/CarritoContext';
import { formatearSoles } from '../../lib/formato';
import { cn } from '../../lib/utils';
import { useCatalogoTienda } from '../../context/CatalogoTiendaContext';
import { estadoStock } from '../../mocks/tienda.mock';
import { Estrellas } from './Estrellas';

export function ChipEtiqueta({ children, className }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border border-primary/40 bg-black/70 px-2.5 py-1 font-mono text-[0.6rem] font-semibold uppercase tracking-[0.16em] text-accent-foreground',
        className,
      )}
    >
      {children}
    </span>
  );
}

export function ChipStock({ producto, className }) {
  const estado = estadoStock(producto);
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 font-mono text-[0.65rem] uppercase tracking-[0.12em]',
        estado.tono === 'disponible' && 'text-success',
        estado.tono === 'pocos' && 'text-warning',
        estado.tono === 'agotado' && 'text-destructive',
        className,
      )}
    >
      <span className="size-1.5 animate-respirar rounded-full bg-current" aria-hidden="true" />
      {estado.texto}
    </span>
  );
}

export function TarjetaProducto({ producto, prioridad = false, tituloComo: Titulo = 'h3', className }) {
  const { agregar } = useCarrito();
  const { categoriaPorId } = useCatalogoTienda();
  const [cargada, setCargada] = useState(false);
  const agotado = producto.stock <= 0;
  const enlace = `/catalogo/${producto.slug}`;

  return (
    <article className={cn('th-caja th-esquinas th-elevable group relative flex h-full flex-col overflow-hidden', className)}>
      <div className={cn('relative aspect-square overflow-hidden', !cargada && 'th-carga')}>
        <Image
          src={producto.imagenes[0]}
          alt=""
          fill
          priority={prioridad}
          sizes="(min-width: 1280px) 20rem, (min-width: 768px) 40vw, 90vw"
          onLoad={() => setCargada(true)}
          className={cn(
            'object-cover transition-[opacity,transform] duration-700 ease-out group-hover:scale-110',
            cargada ? 'opacity-100' : 'opacity-0',
            agotado && 'grayscale',
          )}
        />
        <span className="absolute inset-0 bg-[radial-gradient(70%_55%_at_50%_105%,hsl(var(--primary)/0.5),transparent)] opacity-50 transition-opacity duration-500 group-hover:opacity-100" aria-hidden="true" />
        <span className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-[#0b0a10] to-transparent" aria-hidden="true" />
      </div>

      <div className="absolute left-4 top-4 flex flex-wrap gap-2">
        {producto.etiqueta && <ChipEtiqueta>{producto.etiqueta}</ChipEtiqueta>}
        {agotado && <ChipEtiqueta className="border-destructive/50 text-destructive">Agotado</ChipEtiqueta>}
      </div>

      <div className="flex flex-1 flex-col gap-2.5 p-5">
        <p className="font-mono text-[0.6rem] uppercase tracking-[0.18em] text-[#d9b46a]">
          {[producto.marca, categoriaPorId(producto.categoria_id)?.nombre].filter(Boolean).join(' · ') || producto.sku}
        </p>
        <Titulo className="font-display text-[1.05rem] leading-snug text-white">
          <Link href={enlace} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
            {producto.nombre}
          </Link>
        </Titulo>
        {producto.resenas > 0 && <Estrellas valor={producto.calificacion} resenas={producto.resenas} />}
        <ChipStock producto={producto} />
        <div className="mt-auto flex items-center justify-between gap-3 pt-2">
          <p className="flex flex-wrap items-baseline gap-2">
            <span className="font-display text-2xl text-white">{formatearSoles(producto.precio_venta)}</span>
            {producto.precio_anterior && <span className="text-sm text-muted-foreground line-through">{formatearSoles(producto.precio_anterior)}</span>}
          </p>
          {agotado ? (
            <span className="relative z-10 inline-flex items-center gap-1 font-display text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
              Ver <ArrowRight className="size-3.5" aria-hidden="true" />
            </span>
          ) : (
            <button
              type="button"
              onClick={() => agregar(producto)}
              className="degradado-marca relative z-10 grid size-11 shrink-0 place-items-center rounded-full text-white shadow-brillo transition-transform duration-300 hover:rotate-90 hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-95"
              aria-label={`Agregar ${producto.nombre} al carrito`}
            >
              <Plus className="size-5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
