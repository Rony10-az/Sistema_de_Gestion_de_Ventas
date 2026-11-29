'use client';

// "Tu equipo funciona en cadena" como escenario fijo: sobre una foto, el título se
// enciende palabra por palabra, sube, y aparecen los tres eslabones mientras se llena
// la línea que los une. En celular se muestra todo en columna.

import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Cable, Wrench, Zap } from 'lucide-react';
import { foto } from '../../../mocks/tienda.mock';
import { Palabras } from '../movimiento/Efectos';
import { useEscenario } from '../movimiento/escenario';

const ESLABONES = [
  {
    icono: Zap, titulo: 'Energía', imagen: foto('photo-1557767382-97b28f5488e7'),
    texto: 'Un buen cargador y un cable que aguante. Sin eso, todo lo demás se queda sin batería.',
    enlace: { texto: 'Cargadores y cables', href: '/catalogo?categoria=cargadores-y-cables' },
  },
  {
    icono: Cable, titulo: 'Conexión', imagen: foto('photo-1760376789487-994070337c76'),
    texto: 'Hubs, HDMI y Wi-Fi para que tu laptop hable con el monitor, la red y tus accesorios.',
    enlace: { texto: 'Ver periféricos', href: '/catalogo?categoria=perifericos' },
  },
  {
    icono: Wrench, titulo: 'Mantenimiento', imagen: foto('photo-1597138804456-e7dca7f59d54'),
    texto: 'Limpieza, pasta térmica y repuestos a tiempo. Es lo que hace que tu equipo dure años.',
    enlace: { texto: 'Repuestos y herramientas', href: '/catalogo?categoria=repuestos' },
  },
];

// Momento (avance de 0 a 1) en que entra cada eslabón
const ENTRADAS = [0.5, 0.65, 0.8];

export function CadenaEscenario() {
  const { ref } = useEscenario();

  return (
    <section ref={ref} id="cadena" data-seccion="Cadena" className="th-escenario" style={{ '--alto': '390vh' }}>
      <div className="th-fijo py-24">
        <div className="th-fondo" aria-hidden="true">
          <Image src={foto('photo-1769085794153-54fd3d57efaf')} alt="" fill sizes="100vw" className="th-acerca object-cover opacity-75" />
          <div className="th-velo" />
          <div className="th-escaner" />
        </div>

        <div className="th-ancho relative z-10 flex flex-col items-center">
          <div className="th-sube flex flex-col items-center gap-4 text-center" style={{ '--ini': 0.38, '--k': 9, '--desde': '24vh', '--escala': 0.32 }}>
            <p className="th-ceja">Cómo elegir</p>
            <h2 className="th-titulo max-w-[18ch] !text-[clamp(2.1rem,min(4.4vw,7.6vh),4.2rem)]">
              <Palabras
                desde={0.02}
                hasta={0.3}
                partes={[{ texto: 'Tu equipo funciona en cadena.' }, { texto: 'Cuida los tres eslabones.', marca: true }]}
              />
            </h2>
            <p
              className="th-entra max-w-[56ch] text-[0.98rem] leading-relaxed text-[#c9cfdc] lg:[@media(max-height:760px)]:hidden"
              style={{ '--ini': 0.28, '--dy': '18px' }}
            >
              Cuando algo falla casi siempre es uno de estos tres: la energía que recibe, cómo se conecta o el mantenimiento que le falta.
            </p>
          </div>

          <div className="relative mt-[2vh] w-full max-w-5xl">
            <div className="relative hidden h-14 md:block" aria-hidden="true">
              <span className="th-entra absolute inset-x-[16.6%] top-1/2 h-px bg-white/10" style={{ '--ini': 0.46, '--dy': '0px' }} />
              <span className="th-llena absolute inset-x-[16.6%] top-1/2 h-0.5 -translate-y-px bg-gradient-to-r from-[#d62fd0] via-[#d9b46a] to-[#d62fd0]" style={{ '--ini': 0.52, '--k': 3 }} />
              <div className="grid h-full grid-cols-3">
                {ESLABONES.map(({ icono: Icono, titulo }, i) => (
                  <div key={titulo} className="grid place-items-center">
                    <span
                      className="th-entra degradado-marca grid h-12 w-14 place-items-center text-white [clip-path:polygon(25%_0,75%_0,100%_50%,75%_100%,25%_100%,0_50%)]"
                      style={{ '--ini': ENTRADAS[i], '--dy': '0px' }}
                    >
                      <Icono className="size-5" />
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <ul className="mt-3 grid gap-5 md:grid-cols-3">
              {ESLABONES.map((e, i) => (
                <li key={e.titulo} className="th-entra" style={{ '--ini': ENTRADAS[i], '--dy': '70px' }}>
                  <Link href={e.enlace.href} className="th-caja th-esquinas th-elevable group flex h-full flex-col overflow-hidden">
                    <span className="relative block h-[clamp(7rem,17vh,12rem)] overflow-hidden border-b border-white/[0.07] lg:[@media(max-height:760px)]:h-[11vh]">
                      <Image src={e.imagen} alt="" fill sizes="(min-width: 768px) 30vw, 92vw" className="object-cover transition-transform duration-700 group-hover:scale-110" />
                    </span>
                    <span className="flex flex-1 flex-col gap-2 p-5 lg:[@media(max-height:760px)]:gap-1 lg:[@media(max-height:760px)]:p-3.5">
                      <span className="font-mono text-[0.6rem] font-bold uppercase tracking-[0.2em] text-[#d9b46a]">Eslabón {i + 1} de 3</span>
                      <span className="font-display text-xl text-white">{e.titulo}</span>
                      <span className="text-sm leading-relaxed text-[#a9b1c3]">{e.texto}</span>
                      <span className="mt-auto inline-flex items-center gap-2 pt-1 text-sm font-semibold text-white">
                        {e.enlace.texto} <ArrowRight className="th-flecha size-4 text-accent-foreground" aria-hidden="true" />
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
