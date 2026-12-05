'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { useCatalogoTienda } from '../../../context/CatalogoTiendaContext';
import { normalizarBusqueda } from '../../../services/tienda.service';
import { EstadoCatalogo } from '../EstadoCatalogo';
import { TarjetaProducto } from '../TarjetaProducto';
import { Hero } from './Hero';

const CONTENIDO = [
  ['temporada', 'Promociones', 'No hay promociones publicadas.'],
  ['propios', 'Marca propia', 'No hay productos de marca propia destacados.'],
  ['opiniones', 'Opiniones de clientes', 'Todavía no hay reseñas publicadas.'],
  ['responsable', 'Contacto y horario', 'El equipo aún no ha publicado los datos de contacto de la tienda.'],
  ['kit', 'Kits recomendados', 'No hay kits destacados publicados.'],
  ['apoyo', 'Programas de apoyo', 'No hay programas anunciados.'],
];

const PREGUNTAS = [
  ['¿Cómo reservo?', 'Agrega productos al carrito e indica tu nombre, documento y celular. Al enviar el pedido recibirás un número de reserva.'],
  ['¿Cuándo pago?', 'El formulario registra la reserva. El pago se realiza al recoger el pedido en tienda.'],
  ['¿Dónde veo las existencias?', 'Cada ficha muestra el stock del catálogo. Al enviar la reserva, el sistema vuelve a verificar la disponibilidad.'],
];

function Seccion({ id, titulo, children }) {
  return (
    <section id={id} data-seccion={titulo} className="th-division scroll-mt-24 py-12 sm:py-16">
      <div className="th-ancho">
        <h2 className="th-titulo mb-5">{titulo}</h2>
        {children}
      </div>
    </section>
  );
}

function BuscarRepuesto({ categorias }) {
  const [texto, setTexto] = useState('');
  const [categoria, setCategoria] = useState('');
  const consulta = new URLSearchParams();
  if (categoria) consulta.set('categoria', categoria);
  if (texto.trim()) consulta.set('q', texto.trim());

  return (
    <Seccion id="asistente" titulo="Encuentra tu repuesto">
      <div className="grid max-w-3xl items-end gap-3 sm:grid-cols-[1fr_1fr_auto]">
        <label className="grid gap-2 text-sm text-white">
          Nombre, modelo o SKU
          <input value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={60} className="h-11 rounded-xl border border-white/15 bg-black/40 px-3" />
        </label>
        <label className="grid gap-2 text-sm text-white">
          Categoría
          <select value={categoria} onChange={(e) => setCategoria(e.target.value)} className="h-11 rounded-xl border border-white/15 bg-[#08070d] px-3">
            <option value="">Todas las categorías</option>
            {categorias.map(({ id, slug, nombre }) => <option key={id} value={slug}>{nombre}</option>)}
          </select>
        </label>
        <Link className="th-boton th-boton-chico" href={consulta.size ? `/catalogo?${consulta}` : '/catalogo'}>
          Buscar <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
    </Seccion>
  );
}

export function InicioReal() {
  const { categorias, productos, estado } = useCatalogoTienda();
  const destacados = [...productos].sort((a, b) => (b.stock > 0) - (a.stock > 0)).slice(0, 4);
  const marcas = [...new Set(productos.map((producto) => producto.marca).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'));

  return (
    <>
      <div data-seccion="Inicio"><Hero /></div>

      <BuscarRepuesto categorias={categorias} />
      <Seccion id="cadena" titulo="Categorías del inventario">
        {estado !== 'listo' && <EstadoCatalogo />}
        {estado === 'listo' && !categorias.length && <p className="th-texto">Todavía no hay categorías publicadas.</p>}
        <ul className="flex flex-wrap gap-3">
          {categorias.map(({ id, slug, nombre }) => (
            <li key={id}><Link className="th-boton-borde th-boton-chico" href={`/catalogo?categoria=${slug}`}>{nombre}</Link></li>
          ))}
        </ul>
        {marcas.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-3" aria-label="Marcas del catálogo">
            {marcas.map((marca) => <li key={marca}><Link href={`/catalogo?q=${encodeURIComponent(normalizarBusqueda(marca))}`} className="th-pildora">{marca}</Link></li>)}
          </ul>
        )}
      </Seccion>

      <Seccion id="destacados" titulo="Productos del catálogo">
        {estado === 'listo' && !destacados.length && <p className="th-texto">Todavía no hay productos publicados.</p>}
        <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {destacados.map((producto) => <li key={producto.id}><TarjetaProducto producto={producto} /></li>)}
        </ul>
        <Link className="th-boton mt-6" href="/catalogo">Ver catálogo completo</Link>
      </Seccion>

      <Seccion id="boleta" titulo="Reserva y recojo">
        <p className="th-texto">El comprobante se emite al pagar en tienda. Guarda el número de reserva para identificar tu pedido.</p>
      </Seccion>
      <Seccion id="respaldo" titulo="Consulta antes de reservar">
        <p className="th-texto">Comprueba el modelo, el código de fabricante y las existencias en la ficha del producto.</p>
      </Seccion>
      {CONTENIDO.map(([id, titulo, estado]) => <Seccion key={id} id={id} titulo={titulo}><p className="th-texto">{estado}</p></Seccion>)}
      <Seccion id="guias" titulo="Guía de compra">
        <p className="th-texto">Busca el SKU o la marca en el catálogo, revisa la ficha y agrega al carrito las unidades que necesitas.</p>
      </Seccion>
      <Seccion id="preguntas" titulo="Preguntas frecuentes">
        <div className="grid gap-3">
          {PREGUNTAS.map(([pregunta, respuesta]) => (
            <details key={pregunta} className="th-caja p-4">
              <summary className="cursor-pointer font-semibold text-white">{pregunta}</summary>
              <p className="th-texto mt-2">{respuesta}</p>
            </details>
          ))}
        </div>
      </Seccion>
    </>
  );
}
