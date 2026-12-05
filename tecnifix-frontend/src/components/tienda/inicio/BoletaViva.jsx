'use client';

// La boleta que se llena sola: un lector pasa por cada casilla y va anotando la compra,
// con el total que sube. Corre solo mientras está en pantalla y vuelve a empezar.

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowRight, ScanLine } from 'lucide-react';
import { useCatalogoTienda } from '../../../context/CatalogoTiendaContext';
import { formatearSoles } from '../../../lib/formato';
import { cn } from '../../../lib/utils';
import { BOLETA } from '../../../mocks/tienda.mock';
import { useEnPantalla } from '../movimiento/escenario';
import { Revelar } from '../Revelar';

const PAUSA = 5; // turnos de espera con la boleta completa

// Con la API la boleta se arma con productos y precios del catálogo: [slug del diseño, cantidad]
const LINEAS_REALES = [
  ['ssd-nvme-1tb', 1], ['memoria-ram-ddr4-16gb', 1], ['kit-mantenimiento-pc', 1], ['cable-usb-c-trenzado-2m', 2],
  ['cargador-gan-65w', 1], ['mouse-inalambrico-silencioso', 1], ['audifonos-tws', 1], ['cable-hdmi-2-1-2m', 1],
];

export function BoletaViva() {
  const { demo, productoDelDiseno } = useCatalogoTienda();
  const reales = demo ? [] : LINEAS_REALES
    .map(([slug, cantidad]) => [productoDelDiseno(slug), cantidad])
    .filter(([producto]) => producto)
    .map(([producto, cantidad]) => [producto.nombre, cantidad, producto.precio_venta]);
  const lineas = reales.length ? reales : BOLETA;
  const cuantas = lineas.length;
  const [ref, visible] = useEnPantalla({ margen: '0px 0px -20% 0px' });
  const [paso, setPaso] = useState(0);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setPaso(cuantas);
      return undefined;
    }
    if (!visible) return undefined;
    const id = setInterval(() => setPaso((n) => (n >= cuantas + PAUSA ? 0 : n + 1)), 650);
    return () => clearInterval(id);
  }, [visible, cuantas]);

  const anotadas = Math.min(paso, cuantas);
  const total = lineas.slice(0, anotadas).reduce((s, [, c, p]) => s + c * p, 0);
  const completa = anotadas === cuantas;

  return (
    <section ref={ref} id="boleta" data-seccion="Boleta" style={{ '--estimado': '484px' }} className="th-cerca th-rejilla th-division overflow-hidden py-24 lg:py-32">
      <div className="th-ancho grid items-center gap-14 lg:grid-cols-[0.85fr_1.15fr]">
        <div className="flex flex-col items-start gap-6">
          <Revelar as="p" className="th-ceja">Así se registra una venta</Revelar>
          <Revelar as="h2" retraso={1} className="th-titulo">
            Tu compra, <span className="texto-marca">anotada línea por línea.</span>
          </Revelar>
          <Revelar as="p" retraso={2} className="th-texto max-w-[50ch]">
            Cada producto que pasa por la caja descuenta el stock y aparece en tu boleta electrónica, con el IGV calculado.
          </Revelar>
          <Revelar retraso={3}>
            <p className="flex items-center gap-3 rounded-full border border-primary/40 bg-primary/10 px-4 py-2 font-mono text-[0.68rem] uppercase tracking-[0.18em] text-white" aria-live="off">
              <span className="size-1.5 animate-respirar rounded-full bg-primary" aria-hidden="true" />
              {completa ? 'Boleta lista' : 'Anotando producto por producto…'}
            </p>
          </Revelar>
          <Revelar retraso={4} className="flex flex-col items-start gap-3">
            <Link href="/catalogo" className="th-boton">
              Armar mi pedido <ArrowRight className="th-flecha size-4" aria-hidden="true" />
            </Link>
          </Revelar>
        </div>

        <Revelar retraso={2} className="relative [perspective:1600px]">
          <span className="absolute -inset-24 bg-[radial-gradient(closest-side,hsl(var(--primary)/0.18),transparent)]" aria-hidden="true" />
          {/* Placa trasera */}
          <span className="absolute inset-x-8 -bottom-8 top-24 hidden -rotate-[7deg] rounded-3xl border border-[#d9b46a]/30 bg-gradient-to-br from-[#3a2c16] to-[#171006] sm:block" aria-hidden="true" />
          <div className="relative overflow-hidden rounded-3xl border-2 border-[#d9b46a]/70 bg-gradient-to-br from-[#14121b] to-[#08070c] p-5 shadow-[0_40px_90px_-35px_rgb(217_180_106/0.45)] transition-transform duration-700 lg:[transform:rotateY(-9deg)_rotateX(4deg)] lg:hover:[transform:none] sm:p-7">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#d9b46a]/40 pb-3 font-mono text-[#d9b46a]">
              <span className="text-sm font-bold tracking-[0.3em]">TECNIFIX</span>
              <span className="text-xs">BOLETA ELECTRÓNICA · B001-000128</span>
            </div>
            <ol className="grid sm:grid-cols-2 sm:gap-x-6">
              {lineas.map(([nombre, cantidad, precio], i) => {
                const escrita = i < anotadas;
                const activa = i === anotadas - 1 && !completa;
                return (
                  <li key={nombre} className="relative flex h-14 items-center gap-3 border-b border-[#d9b46a]/20">
                    <span className="font-mono text-[0.65rem] text-[#d9b46a]/70">{String(i + 1).padStart(2, '0')}</span>
                    <span
                      className={cn(
                        'min-w-0 flex-1 truncate font-mono text-[0.8rem] uppercase text-white transition-[clip-path] duration-500 ease-linear',
                        escrita ? '[clip-path:inset(0_0_0_0)]' : '[clip-path:inset(0_100%_0_0)]',
                      )}
                    >
                      {cantidad} × {nombre}
                    </span>
                    <span className={cn('font-mono text-[0.75rem] tabular-nums text-[#f3dfae] transition-opacity delay-300 duration-300', escrita ? 'opacity-100' : 'opacity-0')}>
                      {precio ? formatearSoles(cantidad * precio) : 'Gratis'}
                    </span>
                    {activa && (
                      <span className="th-cambio pointer-events-none absolute -right-1 -top-1 grid size-9 place-items-center rounded-full bg-primary text-white shadow-[0_0_24px_hsl(var(--primary))]" aria-hidden="true">
                        <ScanLine className="size-4" />
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
            <dl className="mt-4 flex flex-wrap items-end justify-between gap-3 font-mono">
              <div className="text-xs text-muted-foreground">
                <dt className="inline">IGV incluido (18 %): </dt>
                <dd className="inline tabular-nums">{formatearSoles(total - total / 1.18)}</dd>
              </div>
              <div className="text-right">
                <dt className="text-[0.65rem] uppercase tracking-[0.24em] text-[#d9b46a]">Total</dt>
                <dd className="font-display text-3xl tabular-nums text-white">{formatearSoles(total)}</dd>
              </div>
            </dl>
          </div>
        </Revelar>
      </div>
    </section>
  );
}
