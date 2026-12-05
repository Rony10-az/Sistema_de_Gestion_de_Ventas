'use client';

// Catálogo: cabecera de colección, botones "Filtros" y "Ordenar", búsqueda, rejilla con
// aparición escalonada y preguntas al final. Categoría y búsqueda quedan en la URL.

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, BadgeCheck, Check, ChevronDown, PackageSearch, Plus, Search, SlidersHorizontal, Store, Truck, X } from 'lucide-react';
import { formatearSoles } from '../../lib/formato';
import { cn } from '../../lib/utils';
import { PREGUNTAS } from '../../mocks/tienda.mock';
import { useCatalogoTienda } from '../../context/CatalogoTiendaContext';
import { EstadoCatalogo } from './EstadoCatalogo';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../ui/dropdown-menu';
import { FiltrosCatalogo, SIN_FILTROS } from './FiltrosCatalogo';
import { Revelar } from './Revelar';
import { TarjetaProducto } from './TarjetaProducto';

const ORDENES = [
  { valor: 'destacados', texto: 'Destacados' },
  { valor: 'vendidos', texto: 'Más comentados' },
  { valor: 'precio-asc', texto: 'Precio: menor a mayor' },
  { valor: 'precio-desc', texto: 'Precio: mayor a menor' },
  { valor: 'nombre', texto: 'Nombre: A a Z' },
  { valor: 'calificacion', texto: 'Mejor calificados' },
];

const COMPARAR = {
  destacados: (a, b) => (b.stock > 0) - (a.stock > 0) || Boolean(b.etiqueta) - Boolean(a.etiqueta) || (b.resenas ?? 0) - (a.resenas ?? 0),
  vendidos: (a, b) => (b.resenas ?? 0) - (a.resenas ?? 0),
  'precio-asc': (a, b) => a.precio_venta - b.precio_venta,
  'precio-desc': (a, b) => b.precio_venta - a.precio_venta,
  nombre: (a, b) => a.nombre.localeCompare(b.nombre, 'es'),
  calificacion: (a, b) => b.calificacion - a.calificacion,
};

const normalizar = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const pastilla = 'inline-flex h-10 items-center gap-2.5 rounded-full border border-white/10 bg-white/[0.025] px-5 font-mono text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-white transition-colors hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

export function CatalogoCliente({ categoriaInicial = '', busquedaInicial = '' }) {
  const pathname = usePathname();
  const { productos, categorias, categoriaPorId, categoriaPorSlug, demo, estado } = useCatalogoTienda();
  const [filtros, setFiltros] = useState({ ...SIN_FILTROS, categoria: categoriaInicial });
  const [busqueda, setBusqueda] = useState(busquedaInicial.slice(0, 60));
  const [orden, setOrden] = useState('destacados');
  const [panel, setPanel] = useState(false);

  // Si se llega desde el menú con otra categoría (o búsqueda) estando ya en el catálogo.
  useEffect(() => setFiltros((f) => ({ ...f, categoria: categoriaInicial })), [categoriaInicial]);
  useEffect(() => setBusqueda(busquedaInicial.slice(0, 60)), [busquedaInicial]);

  // Cambia la URL sin recargar la página (así el campo de búsqueda no pierde el foco).
  const actualizarUrl = (categoria, q) => {
    const params = new URLSearchParams();
    if (categoria) params.set('categoria', categoria);
    if (q.trim()) params.set('q', q.trim());
    const texto = params.toString();
    window.history.replaceState(null, '', texto ? `${pathname}?${texto}` : pathname);
  };
  const aplicar = (nuevos) => {
    setFiltros(nuevos);
    actualizarUrl(nuevos.categoria, busqueda);
  };
  const escribir = (texto) => {
    setBusqueda(texto);
    actualizarUrl(filtros.categoria, texto);
  };

  const lista = useMemo(() => {
    const cat = categoriaPorSlug(filtros.categoria);
    const q = normalizar(busqueda.trim());
    return productos.filter(
      (x) =>
        (!cat || x.categoria_id === cat.id) &&
        (!filtros.soloStock || x.stock > 0) &&
        (filtros.minimo === '' || x.precio_venta >= Number(filtros.minimo)) &&
        (filtros.maximo === '' || x.precio_venta <= Number(filtros.maximo)) &&
        (!q || normalizar(`${x.nombre} ${x.sku} ${x.codigo_fabricante ?? ''} ${x.gtin ?? ''} ${x.marca ?? ''} ${categoriaPorId(x.categoria_id)?.nombre ?? ''}`).includes(q)),
    ).sort(COMPARAR[orden]);
  }, [filtros, busqueda, orden, productos, categoriaPorId, categoriaPorSlug]);

  const actual = categoriaPorSlug(filtros.categoria);
  const palabras = (actual?.nombre ?? 'Repuestos y accesorios').split(' ');

  // Filtros activos, cada uno con su forma de quitarlo
  const activos = [
    filtros.soloStock && { texto: 'Solo con stock', quitar: { soloStock: false } },
    filtros.minimo !== '' && { texto: `Desde ${formatearSoles(filtros.minimo)}`, quitar: { minimo: '' } },
    filtros.maximo !== '' && { texto: `Hasta ${formatearSoles(filtros.maximo)}`, quitar: { maximo: '' } },
  ].filter(Boolean);

  return (
    <>
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute right-[-12%] top-[-45%] -z-0 h-[52rem] w-[66rem] bg-[radial-gradient(closest-side,hsl(var(--primary)/0.2),transparent)]" aria-hidden="true" />
        <div className="th-ancho relative pb-9 pt-12 lg:pt-16">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex flex-col items-start gap-5">
              <nav aria-label="Ruta" className="th-pildora th-cascada font-mono !text-[0.62rem] uppercase tracking-[0.18em]">
                <span className="size-1.5 animate-respirar rounded-full bg-primary" aria-hidden="true" />
                <Link href="/" className="hover:text-white">Tienda</Link> · <span className="text-white">TecniFix</span>
              </nav>
              <h1 key={filtros.categoria} className="th-cambio font-display text-[clamp(2.5rem,5.4vw,4.75rem)] font-normal leading-none tracking-[-0.03em] text-white">
                {palabras.slice(0, -1).join(' ')} <span className="texto-marca">{palabras.at(-1)}</span>
              </h1>
              <p className="th-texto th-cascada max-w-[58ch]" style={{ animationDelay: '90ms' }}>
                {actual?.resumen || 'Consulta el inventario, compara precios y reserva para recoger en tienda.'}
              </p>
              {demo && <ul className="th-cascada flex flex-wrap gap-2" style={{ animationDelay: '160ms' }}>
                {[[BadgeCheck, 'Originales y sellados'], [Store, 'Recojo el mismo día'], [Truck, 'Envíos a todo Lima']].map(([Icono, texto]) => (
                  <li key={texto} className="th-pildora">
                    <Icono className="size-4 text-accent-foreground" aria-hidden="true" /> {texto}
                  </li>
                ))}
              </ul>}
            </div>
            <div className="th-cascada flex flex-col items-start gap-4 lg:items-end" style={{ animationDelay: '220ms' }}>
              {estado === 'listo' && <p className="flex items-baseline gap-2" aria-live="polite">
                <span key={lista.length} className="th-cambio texto-marca font-display text-6xl font-light leading-none">{lista.length}</span>
                <span className="font-mono text-[0.62rem] uppercase tracking-[0.2em] text-muted-foreground">{lista.length === 1 ? 'producto' : 'productos'}</span>
              </p>}
              <Link href="/#asistente" className="th-boton-borde th-boton-chico">
                <Search className="size-3.5" aria-hidden="true" /> ¿Cuál me sirve?
              </Link>
            </div>
          </div>

          <ul className="sin-barra mt-8 flex gap-2 overflow-x-auto" aria-label="Categorías">
            {[{ slug: '', nombre: 'Todos' }, ...categorias].map((c, i) => (
              <li key={c.slug || 'todos'} className="th-cascada shrink-0" style={{ animationDelay: `${260 + i * 40}ms` }}>
                <button
                  type="button"
                  aria-pressed={filtros.categoria === c.slug}
                  onClick={() => aplicar({ ...filtros, categoria: c.slug })}
                  className={cn(
                    'rounded-full border px-4 py-2 text-sm transition-all',
                    filtros.categoria === c.slug ? 'degradado-marca border-transparent text-white shadow-brillo' : 'border-white/10 bg-white/[0.02] text-white/80 hover:border-white/30 hover:text-white',
                  )}
                >
                  {c.nombre}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="th-ancho" aria-label="Productos">
        <div className="sticky top-[var(--cabecera)] z-20 -mx-4 flex flex-wrap items-center gap-3 border-y border-white/[0.06] bg-[#030305]/[0.97] px-4 py-3.5 md:-mx-9 md:px-9">
          <button type="button" onClick={() => setPanel(true)} className={pastilla}>
            <SlidersHorizontal className="size-3.5" aria-hidden="true" /> Filtros
            {activos.length > 0 && <span className="degradado-marca grid size-4 place-items-center rounded-full text-[0.6rem]">{activos.length}</span>}
          </button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button type="button" className={pastilla}>
                Ordenar por <ChevronDown className="size-3.5" aria-hidden="true" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-60 rounded-2xl border-white/10 bg-[#08070d] p-1.5">
              {ORDENES.filter((o) => demo || !['vendidos', 'calificacion'].includes(o.valor)).map((o) => (
                <DropdownMenuItem key={o.valor} onSelect={() => setOrden(o.valor)} className="justify-between rounded-xl py-2.5 text-sm">
                  {o.texto}
                  {orden === o.valor && <Check className="size-4 text-accent-foreground" aria-label="elegido" />}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          {activos.map((a) => (
            <button key={a.texto} type="button" onClick={() => aplicar({ ...filtros, ...a.quitar })} className="th-cambio inline-flex h-8 items-center gap-2 rounded-full border border-primary/50 bg-primary/10 px-3 text-xs text-white" aria-label={`Quitar filtro: ${a.texto}`}>
              {a.texto} <X className="size-3" aria-hidden="true" />
            </button>
          ))}
          <label className="relative ml-auto">
            <span className="sr-only">Buscar en el catálogo</span>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <input
              value={busqueda}
              maxLength={60}
              onChange={(e) => escribir(e.target.value)}
              placeholder="Buscar…"
              className="h-10 w-44 rounded-full border border-white/10 bg-white/[0.025] pl-10 pr-9 text-sm text-white outline-none placeholder:text-muted-foreground focus:border-primary/60 sm:w-60"
            />
            {busqueda && (
              <button type="button" onClick={() => escribir('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-white" aria-label="Borrar búsqueda">
                <X className="size-4" aria-hidden="true" />
              </button>
            )}
          </label>
        </div>

        {estado !== 'listo' ? <EstadoCatalogo /> : lista.length === 0 ? (
          <div className="th-cascada my-20 flex flex-col items-center gap-4 rounded-3xl border border-dashed border-white/10 bg-white/[0.02] px-6 py-16 text-center">
            <span className="grid size-16 place-items-center rounded-2xl border border-primary/30 bg-primary/10">
              <PackageSearch className="size-7 text-accent-foreground" aria-hidden="true" />
            </span>
            <p className="font-display text-2xl font-light text-white">No hay productos con esos filtros</p>
            <p className="max-w-[44ch] text-muted-foreground">Prueba con otra categoría o quita algún filtro. También puedes preguntarle al asistente.</p>
            <button
              type="button"
              onClick={() => {
                setBusqueda('');
                setFiltros(SIN_FILTROS);
                actualizarUrl('', '');
              }}
              className="th-boton-borde th-boton-chico mt-2"
            >
              Ver todo el catálogo
            </button>
          </div>
        ) : (
          <ul className="grid gap-5 py-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {lista.map((x, i) => (
              <Revelar as="li" key={`${filtros.categoria}-${orden}-${x.id}`} retraso={i % 4}>
                <TarjetaProducto producto={x} prioridad={i < 4} tituloComo="h2" />
              </Revelar>
            ))}
          </ul>
        )}
      </section>

      {!demo && <div className="th-ancho pb-12"><Link className="th-boton-borde th-boton-chico" href="/#preguntas">Preguntas sobre reservas</Link></div>}
      {demo && <section className="th-ancho grid gap-12 py-24 lg:grid-cols-[0.8fr_1.2fr]" aria-label="Preguntas frecuentes">
        <div className="flex flex-col items-start gap-5">
          <Revelar as="h2" className="th-titulo">
            Resuelto, <span className="texto-marca">antes de que elijas.</span>
          </Revelar>
          <Revelar as="p" retraso={1} className="th-texto max-w-[40ch]">Las preguntas que más llegan antes de la primera compra.</Revelar>
          <Revelar retraso={2}>
            <button type="button" onClick={() => window.dispatchEvent(new Event('tecnifix:abrir-chat'))} className="th-boton-borde th-boton-chico">
              ¿Otra duda? Escríbenos <ArrowRight className="th-flecha size-3.5" aria-hidden="true" />
            </button>
          </Revelar>
        </div>
        <div className="flex flex-col gap-3">
          {PREGUNTAS.map(({ p, r }, i) => (
            <Revelar key={p} retraso={i}>
              <details className="th-caja group !rounded-2xl px-5 open:border-primary/40">
                <summary className="flex cursor-pointer list-none items-center gap-4 py-4 text-white [&::-webkit-details-marker]:hidden">
                  <span className="font-mono text-[0.65rem] text-[#d9b46a]">{String(i + 1).padStart(2, '0')}</span>
                  <span className="flex-1 font-display">{p}</span>
                  <Plus className="size-4 text-accent-foreground transition-transform duration-300 group-open:rotate-45" aria-hidden="true" />
                </summary>
                <p className="animate-in fade-in slide-in-from-top-1 pb-5 pl-9 leading-relaxed text-muted-foreground">{r}</p>
              </details>
            </Revelar>
          ))}
        </div>
      </section>}

      <FiltrosCatalogo categorias={categorias} abierto={panel} alCambiar={setPanel} filtros={filtros} alAplicar={aplicar} />
    </>
  );
}
