'use client';

// Panel lateral de filtros del catálogo: categoría, disponibilidad y rango de precio.
// El precio se valida en el navegador (el backend deberá validarlo cuando exista la ruta).

import { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '../../lib/utils';
import { CATEGORIAS } from '../../mocks/tienda.mock';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '../ui/sheet';

export const SIN_FILTROS = { categoria: '', soloStock: false, minimo: '', maximo: '' };
const TOPE = 10000;

function validarPrecios({ minimo, maximo }) {
  const valido = (v) => v === '' || (/^\d+(\.\d{1,2})?$/.test(v) && Number(v) <= TOPE);
  if (!valido(minimo) || !valido(maximo)) return `Usa montos entre 0 y ${TOPE}, con hasta dos decimales.`;
  if (minimo !== '' && maximo !== '' && Number(minimo) > Number(maximo)) return 'El mínimo no puede ser mayor que el máximo.';
  return '';
}

function Grupo({ titulo, abierto, children }) {
  return (
    <details open={abierto} className="group border-b border-white/[0.08]">
      <summary className="flex cursor-pointer list-none items-center justify-between py-4 text-sm font-semibold text-white [&::-webkit-details-marker]:hidden">
        {titulo}
        <ChevronDown className="size-4 text-accent-foreground transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>
      <div className="animate-in fade-in slide-in-from-top-1 pb-5">{children}</div>
    </details>
  );
}

export function FiltrosCatalogo({ abierto, alCambiar, filtros, alAplicar }) {
  const [borrador, setBorrador] = useState(filtros);
  useEffect(() => {
    if (abierto) setBorrador(filtros);
  }, [abierto, filtros]);

  const error = validarPrecios(borrador);
  const poner = (campo, valor) => setBorrador((b) => ({ ...b, [campo]: valor }));

  const aplicar = (e) => {
    e.preventDefault();
    if (error) return;
    alAplicar(borrador);
    alCambiar(false);
  };

  return (
    <Sheet open={abierto} onOpenChange={alCambiar}>
      <SheetContent side="right" className="flex w-[24rem] max-w-[92vw] flex-col gap-0 border-white/10 bg-[#07060b] p-0 sm:max-w-[24rem]">
        <div className="border-b border-white/[0.08] px-6 py-6">
          <SheetTitle className="font-display text-sm font-semibold uppercase tracking-[0.22em] text-white">Filtros</SheetTitle>
          <SheetDescription className="mt-1 text-xs text-muted-foreground">Elige y pulsa Aplicar.</SheetDescription>
        </div>
        <form onSubmit={aplicar} noValidate className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 overflow-y-auto px-6">
            <Grupo titulo="Categoría" abierto>
              <div className="flex flex-col gap-1">
                {[{ slug: '', nombre: 'Todas' }, ...CATEGORIAS].map((c) => (
                  <label key={c.slug || 'todas'} className={cn('flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-sm', borrador.categoria === c.slug ? 'bg-primary/10 text-white' : 'text-white/75 hover:bg-white/[0.04]')}>
                    <input type="radio" name="categoria" checked={borrador.categoria === c.slug} onChange={() => poner('categoria', c.slug)} className="size-4 accent-[hsl(296_73%_50%)]" />
                    {c.nombre}
                  </label>
                ))}
              </div>
            </Grupo>
            <Grupo titulo="Disponibilidad" abierto>
              <label className="flex cursor-pointer items-center gap-3 px-3 text-sm text-white/85">
                <input type="checkbox" checked={borrador.soloStock} onChange={(e) => poner('soloStock', e.target.checked)} className="size-4 accent-[hsl(296_73%_50%)]" />
                Solo con stock
              </label>
            </Grupo>
            <Grupo titulo="Precio (S/)" abierto>
              <div className="grid grid-cols-2 gap-3">
                {[['minimo', 'Mínimo'], ['maximo', 'Máximo']].map(([campo, texto]) => (
                  <label key={campo} className="flex flex-col gap-1.5 text-xs text-muted-foreground">
                    {texto}
                    <input
                      inputMode="decimal"
                      value={borrador[campo]}
                      maxLength={8}
                      onChange={(e) => poner(campo, e.target.value.replace(',', '.').trim())}
                      aria-invalid={Boolean(error)}
                      className="h-11 rounded-xl border border-white/10 bg-white/[0.04] px-3 text-sm text-white outline-none focus:border-primary/70"
                    />
                  </label>
                ))}
              </div>
              {error && (
                <p role="alert" className="mt-2 text-xs text-[#ff7b8e]">
                  {error}
                </p>
              )}
            </Grupo>
          </div>
          <div className="flex items-center gap-3 border-t border-white/[0.08] p-5">
            <button type="submit" disabled={Boolean(error)} className="th-boton th-boton-chico !h-11 flex-1">
              Aplicar
            </button>
            <button
              type="button"
              onClick={() => {
                alAplicar(SIN_FILTROS);
                alCambiar(false);
              }}
              className="px-3 text-sm font-semibold text-white underline-offset-4 hover:underline"
            >
              Limpiar
            </button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}
