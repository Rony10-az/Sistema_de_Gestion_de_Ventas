'use client';

// "No lo creas. Compruébalo.": escenario fijo donde el título se enciende al centro,
// se corre a la izquierda y entra un panel que va marcando cada compromiso (n/8).
// Debajo, las marcas con las que trabaja la tienda.

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { ArrowUpRight, BadgeCheck, Check, Hash, PackageCheck, Receipt, ShieldCheck, Tag, Warehouse, Wrench } from 'lucide-react';
import { useCatalogoTienda } from '../../../context/CatalogoTiendaContext';
import { cn } from '../../../lib/utils';
import { PRUEBAS, foto } from '../../../mocks/tienda.mock';
import { Palabras } from '../movimiento/Efectos';
import { anim, useEscenario } from '../movimiento/escenario';
import { Revelar } from '../Revelar';

const ICONOS = [Receipt, Warehouse, ShieldCheck, Tag, PackageCheck, Hash, Wrench, BadgeCheck];
const INICIO = 0.42; // avance en que se marca la primera fila
const FIN = 0.92;

export function PruebasEscenario() {
  const [marcadas, setMarcadas] = useState(0);
  const { marcas, hrefCategoria } = useCatalogoTienda();
  const destino = (href) => (href.startsWith('/catalogo?categoria=') ? hrefCategoria(href.split('=')[1]) : href);
  const { ref, fijo } = useEscenario((p) => {
    setMarcadas(Math.max(0, Math.min(PRUEBAS.length, Math.floor(((p - INICIO) / (FIN - INICIO)) * PRUEBAS.length) + 1)));
  });
  const hechas = fijo ? marcadas : PRUEBAS.length;

  return (
    <>
      <section ref={ref} id="respaldo" data-seccion="Respaldo" className="th-escenario scroll-mt-16" style={{ '--alto': '300vh' }}>
        <div className="th-fijo py-24">
          <div className="th-fondo" aria-hidden="true">
            <Image src={foto('photo-1597138804456-e7dca7f59d54')} alt="" fill sizes="100vw" className="object-cover opacity-75 will-change-transform" {...anim('acerca')} />
            <div className="th-velo" />
            <div className="th-escaner" />
          </div>

          <div className="th-ancho relative z-10 grid items-center gap-10 lg:grid-cols-[0.9fr_1.1fr]">
            {/* Empieza centrado y se corre a su columna */}
            <div className="th-sube flex flex-col gap-5" {...anim('mueve', 0.26, { k: 8, dx: 30, escala: 0.14 })}>
              <p className="th-ceja">Confianza que puedes revisar</p>
              <h2 className="th-titulo th-titulo-xxl !font-normal">
                <Palabras
                  desde={0.02}
                  hasta={0.22}
                  partes={[{ texto: 'No lo', salto: true }, { texto: 'creas.', salto: true }, { texto: 'Compruébalo.', marca: true }]}
                />
              </h2>
              <p className="max-w-[42ch] text-lg leading-relaxed text-[#e1e4ee]" {...anim('entra', 0.18, { dy: 20 })}>
                No te pedimos que confíes en promesas: cada punto de la lista se ve en tu comprobante, en tu garantía o en el mostrador.
              </p>
            </div>

            <div {...anim('entra', 0.34, { k: 10, dy: 0, dx: 90 })}>
              <div className="th-caja th-esquinas overflow-hidden">
                <div className="th-ventana-barra uppercase tracking-[0.16em]">
                  <span className="flex items-center gap-2.5 text-white">
                    <span className="size-2 animate-respirar rounded-full bg-[#d9b46a]" aria-hidden="true" /> Compromisos de la tienda
                  </span>
                  <span>
                    Cumplidos <strong className="text-white">{hechas}</strong>/{PRUEBAS.length}
                  </span>
                </div>
                <ul>
                  {PRUEBAS.map((x, i) => {
                    const Icono = ICONOS[i];
                    const lista = i < hechas;
                    return (
                      <li
                        key={x.titulo}
                        className={cn(
                          'grid grid-cols-[auto_1fr_auto] items-center gap-x-4 border-b border-white/[0.06] px-5 py-[min(0.7rem,1.05vh)] transition-[background-color,opacity] duration-500 last:border-0 sm:grid-cols-[auto_7.5rem_1fr_auto]',
                          lista ? 'bg-[#d9b46a]/[0.05] opacity-100' : 'opacity-35',
                        )}
                      >
                        <Icono className="size-4 text-[#d9b46a]" aria-hidden="true" />
                        <span className="hidden font-mono text-[0.58rem] uppercase tracking-[0.14em] text-muted-foreground sm:block">{x.dato}</span>
                        <span className="min-w-0">
                          <span className="block text-sm font-semibold text-white">{x.titulo}</span>
                          <span className="block truncate text-xs text-muted-foreground">{x.detalle}</span>
                        </span>
                        <span className="flex items-center gap-2">
                          <span
                            className={cn('degradado-marca grid size-6 place-items-center rounded-full text-white transition-all duration-500', lista ? 'scale-100 opacity-100' : 'scale-0 opacity-0')}
                            aria-label={lista ? 'Cumplido' : undefined}
                          >
                            <Check className="size-3.5" aria-hidden="true" />
                          </span>
                          {x.enlace && (
                            <Link href={destino(x.enlace.href)} className="hidden items-center gap-1 rounded-full border border-white/12 px-3 py-1 text-xs text-white hover:border-primary/60 md:inline-flex">
                              {x.enlace.texto} <ArrowUpRight className="size-3" aria-hidden="true" />
                            </Link>
                          )}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="th-ancho pb-10 pt-6 text-center">
        <Revelar as="p" className="font-mono text-[0.66rem] uppercase tracking-[0.26em] text-muted-foreground">
          Marcas con las que trabajamos
        </Revelar>
        <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {marcas.slice(0, 8).map((m, i) => (
            <Revelar
              as="li"
              key={m}
              retraso={i}
              className="grid h-16 place-items-center rounded-2xl border border-white/[0.08] bg-white/[0.02] font-display text-lg text-white/60 transition-colors hover:border-primary/50 hover:text-white"
            >
              {m}
            </Revelar>
          ))}
        </ul>
      </div>
    </>
  );
}
