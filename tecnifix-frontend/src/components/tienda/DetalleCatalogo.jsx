'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Check, Minus } from 'lucide-react';
import { useCatalogoTienda } from '../../context/CatalogoTiendaContext';
import { obtenerProductoTienda } from '../../services/tienda.service';
import { FichaProducto } from './FichaProducto';
import { Revelar } from './Revelar';
import { TarjetaProducto } from './TarjetaProducto';

const PERFIL = {
  celular: 'Usas celular o tablet',
  laptop: 'Usas laptop',
  pc: 'Usas una PC de escritorio',
  cargar: 'Quieres cargar más rápido',
  mejorar: 'Quieres que tu equipo vaya más rápido',
  reparar: 'Quieres reparar en casa o en el taller',
  conectar: 'Necesitas conectar más accesorios',
  escuchar: 'Quieres escuchar y moverte sin cables',
  trabajar: 'Quieres trabajar o estudiar cómodo',
  jugar: 'Juegas y buscas precisión',
};

const ANTES = [
  'Primero revisa que sea compatible con el modelo de tu equipo.',
  'Si necesitas instalación y no quieres abrir tu equipo, pídela en tienda.',
];

const PASOS = [
  { titulo: 'Reserva', texto: 'Agrégalo al carrito y pulsa Reservar pedido. No pagas todavía.' },
  { titulo: 'Consulta el estado', texto: 'El personal puede ubicar el pedido con el número de reserva.' },
  { titulo: 'Recoge y paga', texto: 'Pagas en tienda y recibes tu comprobante.' },
];

export function DetalleCatalogo({ slug }) {
  const { demo, productos, productoPorSlug, categoriaPorId } = useCatalogoTienda();
  const [consulta, setConsulta] = useState(null);
  const [intento, setIntento] = useState(0);
  const producto = demo ? productoPorSlug(slug) : consulta?.producto;
  const encontrado = demo ? Boolean(producto) : ![400, 404].includes(consulta?.error?.status);

  useEffect(() => {
    if (demo) return;
    let vigente = true;
    obtenerProductoTienda(slug)
      .then((respuesta) => { if (vigente) setConsulta({ producto: respuesta }); })
      .catch((error) => { if (vigente) setConsulta({ error }); });
    return () => { vigente = false; };
  }, [demo, slug, intento]);

  if (!producto) {
    return (
      <section className="th-ancho min-h-[45vh] space-y-5 py-16">
        <h1 className="th-titulo">{encontrado ? 'Ficha del producto' : 'Producto no encontrado'}</h1>
        {encontrado && !consulta?.error && <p role="status" className="th-texto">Cargando producto…</p>}
        {encontrado && consulta?.error && (
          <>
            <p role="alert" className="th-texto">{consulta.error.message}</p>
            <button type="button" onClick={() => { setConsulta(null); setIntento(intento + 1); }} className="th-boton th-boton-chico">Reintentar</button>
          </>
        )}
        <div><Link href="/catalogo" className="th-boton-borde th-boton-chico">Volver al catálogo</Link></div>
      </section>
    );
  }

  const categoria = categoriaPorId(producto.categoria_id);
  const ficha = [
    ...producto.ficha,
    ['Marca', producto.marca],
    ['Categoría', categoria?.nombre],
    ['SKU', producto.sku],
    ['Código de fabricante', producto.codigo_fabricante],
    ['GTIN', producto.gtin],
  ].filter(([, dato]) => dato);
  const relacionados = productos
    .filter((x) => x.id !== producto.id && (x.categoria_id === producto.categoria_id || x.para.some((t) => producto.para.includes(t))))
    .sort((a, b) => (b.categoria_id === producto.categoria_id) - (a.categoria_id === producto.categoria_id))
    .slice(0, 4);

  return (
    <>
      <FichaProducto producto={producto} categoria={categoria} demo={demo} />

      <section className="th-rejilla th-division mt-16 py-24">
        <div className="th-ancho">
          <Revelar as="p" className="th-ceja">De un vistazo</Revelar>
          <Revelar as="h2" retraso={1} className="th-titulo mt-5">
            ¿Es para <span className="texto-marca">ti?</span>
          </Revelar>
          <div className="mt-12 grid gap-5 lg:grid-cols-[1fr_1.1fr]">
            <div className="flex flex-col gap-5">
              {producto.para.length > 0 && <Revelar className="th-caja th-esquinas flex flex-col gap-3 p-7">
                <p className="font-mono text-[0.62rem] font-bold uppercase tracking-[0.2em] text-[#d9b46a]">Te sirve si…</p>
                <ul className="flex flex-col gap-3">
                  {producto.para.map((t) => (
                    <li key={t} className="flex items-center gap-3 text-white/90">
                      <span className="grid size-6 place-items-center rounded-full border border-primary/40 bg-primary/10">
                        <Check className="size-3.5 text-accent-foreground" aria-hidden="true" />
                      </span>
                      {PERFIL[t] ?? t}
                    </li>
                  ))}
                </ul>
              </Revelar>}
              <Revelar retraso={1} className="th-caja flex flex-col gap-3 p-7">
                <p className="font-mono text-[0.62rem] font-bold uppercase tracking-[0.2em] text-muted-foreground">Ten en cuenta</p>
                <ul className="flex flex-col gap-3">
                  {ANTES.map((t) => (
                    <li key={t} className="flex gap-3 text-sm text-white/75">
                      <Minus className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" /> {t}
                    </li>
                  ))}
                </ul>
              </Revelar>
            </div>

            <Revelar retraso={2} className="th-caja th-esquinas self-start overflow-hidden">
              <div className="th-ventana-barra !justify-start">
                <span className="th-puntos-ventana" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
                <span className="truncate">{producto.slug}/ficha-tecnica</span>
              </div>
              <dl className="divide-y divide-white/[0.06]">
                {ficha.map(
                  ([clave, valor]) => (
                    <div key={clave} className="grid grid-cols-[9rem_1fr] gap-4 px-6 py-4 transition-colors hover:bg-white/[0.02] sm:grid-cols-[12rem_1fr]">
                      <dt className="font-mono text-[0.68rem] uppercase tracking-[0.14em] text-muted-foreground">{clave}</dt>
                      <dd className="text-white/90">{valor}</dd>
                    </div>
                  ),
                )}
              </dl>
            </Revelar>
          </div>
        </div>
      </section>

      <section className="th-division relative overflow-hidden py-24">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_80%_at_50%_100%,hsl(var(--primary)/0.2),transparent)]" aria-hidden="true" />
        <div className="th-ancho relative">
          <Revelar as="h2" className="th-titulo">
            Tres pasos y <span className="texto-marca">es tuyo.</span>
          </Revelar>
          <ol className="mt-12 grid gap-5 md:grid-cols-3">
            {PASOS.map((p, i) => (
              <Revelar as="li" key={p.titulo} retraso={i * 2} className="th-caja th-esquinas flex flex-col gap-3 p-7">
                <span className="degradado-marca grid size-10 place-items-center rounded-full font-mono text-sm text-white shadow-brillo">{i + 1}</span>
                <h3 className="font-display text-xl text-white">{p.titulo}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{p.texto}</p>
              </Revelar>
            ))}
          </ol>
        </div>
      </section>

      {relacionados.length > 0 && (
        <section className="th-ancho th-division py-24">
          <Revelar as="h2" className="th-titulo">
            Completa tu <span className="texto-marca">compra.</span>
          </Revelar>
          <Revelar as="p" retraso={1} className="th-texto mt-3">Elegidos por categoría y por el uso que le darías.</Revelar>
          <ul className="mt-12 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {relacionados.map((x, i) => (
              <Revelar as="li" key={x.id} retraso={i}>
                <TarjetaProducto producto={x} />
              </Revelar>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
