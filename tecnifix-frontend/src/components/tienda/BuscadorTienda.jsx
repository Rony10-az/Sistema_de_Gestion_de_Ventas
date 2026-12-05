'use client';

// Buscador en forma de paleta (Ctrl+K): accesos rápidos y, al escribir, resultados por
// grupo. Se maneja con el teclado: flechas para moverse, Enter para abrir y Esc para salir.

import * as DialogPrimitive from '@radix-ui/react-dialog';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Compass, Grid2x2, MessageSquare, Search, ShieldCheck, Wrench } from 'lucide-react';
import { formatearSoles } from '../../lib/formato';
import { cn } from '../../lib/utils';
import { useCatalogoTienda } from '../../context/CatalogoTiendaContext';
import { EstadoCatalogo } from './EstadoCatalogo';

const normalizar = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const RAPIDOS = [
  { icono: Compass, texto: 'Encontrar mi repuesto', detalle: 'Tres preguntas y una recomendación', href: '/#asistente' },
  { icono: Grid2x2, texto: 'Todo el catálogo', detalle: 'Con filtros por categoría y precio', href: '/catalogo' },
  { icono: Wrench, texto: 'Marca propia', detalle: 'Kits armados en el taller', href: '/#propios' },
  { icono: ShieldCheck, texto: 'Compra con respaldo', detalle: 'Garantía y comprobante', href: '/#respaldo' },
  { icono: BookOpen, texto: 'Guías', detalle: 'Aprende antes de comprar', href: '/#guias' },
  { icono: MessageSquare, texto: 'Preguntas frecuentes', detalle: 'Lo que más consultan', href: '/#preguntas' },
];

function buscar(texto, { productos: inventario, categorias: familias, categoriaPorId }) {
  const q = normalizar(texto.trim());
  if (!q) return [{ grupo: 'Acceso rápido', items: RAPIDOS }];
  const productos = inventario.filter((x) => normalizar(`${x.nombre} ${x.sku} ${x.codigo_fabricante ?? ''} ${x.gtin ?? ''} ${x.marca ?? ''} ${categoriaPorId(x.categoria_id)?.nombre ?? ''}`).includes(q))
    .slice(0, 6)
    .map((x) => ({ producto: x, texto: x.nombre, detalle: `${x.marca || x.sku} · ${formatearSoles(x.precio_venta)}`, href: `/catalogo/${x.slug}` }));
  const categorias = familias.filter((c) => normalizar(`${c.nombre} ${c.resumen ?? ''}`).includes(q)).map((c) => ({
    icono: Grid2x2, texto: c.nombre, detalle: 'Categoría', href: `/catalogo?categoria=${c.slug}`,
  }));
  const paginas = RAPIDOS.filter((r) => normalizar(`${r.texto} ${r.detalle}`).includes(q));
  return [
    { grupo: 'Productos', items: productos },
    { grupo: 'Categorías', items: categorias },
    { grupo: 'Páginas y ayuda', items: paginas },
  ].filter((g) => g.items.length);
}

export function BuscadorTienda({ abierto, alCambiar }) {
  const [texto, setTexto] = useState('');
  const [elegido, setElegido] = useState(0);
  const catalogo = useCatalogoTienda();
  const grupos = useMemo(() => buscar(texto, catalogo), [texto, catalogo]);
  const total = grupos.reduce((n, g) => n + g.items.length, 0);

  useEffect(() => setElegido(0), [texto]);
  useEffect(() => {
    document.getElementById(`resultado-${elegido}`)?.scrollIntoView({ block: 'nearest' });
  }, [elegido]);

  const cerrar = () => {
    alCambiar(false);
    setTexto('');
  };

  const alTeclear = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (total) setElegido((i) => (i + (e.key === 'ArrowDown' ? 1 : total - 1)) % total);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      document.getElementById(`resultado-${elegido}`)?.click();
    }
  };

  let indice = -1;

  return (
    <DialogPrimitive.Root open={abierto} onOpenChange={(v) => (v ? alCambiar(true) : cerrar())}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[70] bg-black/70 backdrop-blur-md data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content className="th-panel fixed inset-x-3 top-[11vh] z-[71] mx-auto flex max-h-[76vh] max-w-[40rem] flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#08070d] shadow-[0_40px_100px_-30px_rgb(0_0_0/0.95),0_0_60px_-30px_hsl(var(--brillo))]">
          <DialogPrimitive.Title className="sr-only">Buscar en la tienda</DialogPrimitive.Title>
          <DialogPrimitive.Description className="sr-only">Escribe un producto, una categoría o una pregunta.</DialogPrimitive.Description>

          <div className="flex items-center gap-3 border-b border-white/[0.08] px-5">
            <Search className="size-5 text-accent-foreground" aria-hidden="true" />
            <input
              autoFocus
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              onKeyDown={alTeclear}
              placeholder="Producto, tema o pregunta…"
              aria-label="Buscar en la tienda"
              aria-controls="resultados-buscador"
              maxLength={60}
              className="h-16 min-w-0 flex-1 bg-transparent text-base text-white outline-none placeholder:text-muted-foreground"
            />
            <DialogPrimitive.Close className="th-tecla" aria-label="Cerrar buscador">
              Esc
            </DialogPrimitive.Close>
          </div>

          <div id="resultados-buscador" className="flex-1 overflow-y-auto p-3">
            {texto.trim() && <p className="px-3 pb-1 text-xs text-muted-foreground">{total} {total === 1 ? 'resultado' : 'resultados'}</p>}
            {catalogo.estado !== 'listo' && <EstadoCatalogo />}
            {catalogo.estado === 'listo' && total === 0 && (
              <p className="px-3 py-10 text-center text-white">
                No encontramos &quot;{texto.trim()}&quot;.
                <span className="mt-1 block text-sm text-muted-foreground">Prueba con &quot;cargador&quot;, &quot;SSD&quot; o &quot;pantalla&quot;.</span>
              </p>
            )}
            {grupos.map((g) => (
              <div key={g.grupo}>
                <p className="px-3 pb-1.5 pt-3 font-mono text-[0.6rem] uppercase tracking-[0.2em] text-[#d9b46a]">{g.grupo}</p>
                <ul>
                  {g.items.map(({ icono: Icono, producto, texto: nombre, detalle, href }) => {
                    indice += 1;
                    const i = indice;
                    return (
                      <li key={`${g.grupo}-${href}-${nombre}`} className="th-cascada" style={{ animationDelay: `${Math.min(i, 8) * 35}ms` }}>
                        <Link
                          id={`resultado-${i}`}
                          href={href}
                          onClick={cerrar}
                          onPointerMove={() => setElegido(i)}
                          className={cn(
                            'flex items-center gap-3.5 rounded-2xl border px-3 py-2.5 transition-colors',
                            i === elegido ? 'border-primary/50 bg-primary/10' : 'border-transparent',
                          )}
                        >
                          <span className="relative grid size-11 shrink-0 place-items-center overflow-hidden rounded-xl border border-white/[0.08] bg-black">
                            {producto ? <Image src={producto.imagenes[0]} alt="" fill sizes="44px" className="object-cover" /> : <Icono className="size-4 text-accent-foreground" aria-hidden="true" />}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold text-white">{nombre}</span>
                            <span className="block truncate text-xs text-muted-foreground">{detalle}</span>
                          </span>
                          <ArrowRight className={cn('size-4 text-accent-foreground transition-opacity', i === elegido ? 'opacity-100' : 'opacity-0')} aria-hidden="true" />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>

          <p className="hidden items-center gap-4 border-t border-white/[0.08] px-5 py-3 text-xs text-muted-foreground sm:flex">
            <span><kbd className="th-tecla">↑</kbd> <kbd className="th-tecla">↓</kbd> elegir</span>
            <span><kbd className="th-tecla">Enter</kbd> abrir</span>
            <span><kbd className="th-tecla">Esc</kbd> cerrar</span>
          </p>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
