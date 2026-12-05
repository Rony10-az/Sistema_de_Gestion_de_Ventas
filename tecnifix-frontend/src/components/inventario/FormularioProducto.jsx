'use client';

import { useState } from 'react';
import { Info, TriangleAlert } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { EstadoError, EstadoVacio, TablaCargando } from '@/components/ui/estados';
import Link from 'next/link';
import { listarCategorias } from '@/services/categorias.service';
import { CampoInventario } from './CampoInventario';
import { cargarOpciones, useConsulta } from './useConsulta';
import { enteroValido, importeValido } from './validacion';

const consultarCategorias = () => cargarOpciones(listarCategorias);
const DATOS_CATALOGO = ['marca', 'codigo_fabricante', 'gtin', 'imagen_url'];

function esImagenHttps(valor) {
  try {
    return new URL(valor).protocol === 'https:';
  } catch {
    return false;
  }
}

export function FormularioProducto({ producto, editarPrecios, onGuardar, onCancelar }) {
  const [datos, setDatos] = useState({
    sku: producto?.sku ?? '', nombre: producto?.nombre ?? '', categoria_id: String(producto?.categoria_id ?? ''),
    stock_minimo: String(producto?.stock_minimo ?? ''), precio_compra: String(producto?.precio_compra ?? ''),
    precio_venta: String(producto?.precio_venta ?? ''),
    ...Object.fromEntries(DATOS_CATALOGO.map((nombre) => [nombre, producto?.[nombre] ?? ''])),
  });
  const [errores, setErrores] = useState({});
  const [guardando, setGuardando] = useState(false);
  const categorias = useConsulta(consultarCategorias);
  const bajoCosto = editarPrecios && importeValido(datos.precio_compra, 0) &&
    importeValido(datos.precio_venta, 0.01) && Number(datos.precio_venta) < Number(datos.precio_compra);

  function campo(nombre) {
    return {
      id: nombre, value: datos[nombre], error: errores[nombre],
      onChange: (e) => {
        setDatos({ ...datos, [nombre]: e.target.value });
        setErrores({ ...errores, [nombre]: undefined });
      },
    };
  }

  async function enviar(e) {
    e.preventDefault();
    const sku = datos.sku.trim();
    const nombre = datos.nombre.trim();
    const extras = Object.fromEntries(DATOS_CATALOGO.map((campo) => [campo, datos[campo].trim() || null]));
    const erroresLocales = {};
    if (extras.gtin && !/^(\d{8}|\d{12,14})$/.test(extras.gtin)) erroresLocales.gtin = 'Usa 8, 12, 13 o 14 dígitos.';
    if (extras.imagen_url && !esImagenHttps(extras.imagen_url)) erroresLocales.imagen_url = 'Ingresa una URL válida que empiece con https://.';
    if (!/^[A-Za-z0-9-]{1,30}$/.test(sku)) erroresLocales.sku = 'Usa de 1 a 30 letras, números o guiones.';
    if (nombre.length < 3 || nombre.length > 150) erroresLocales.nombre = 'Escribe un nombre de 3 a 150 caracteres.';
    if (!categorias.datos?.some((c) => c.id === Number(datos.categoria_id))) erroresLocales.categoria_id = 'Selecciona una categoría.';
    if (!enteroValido(datos.stock_minimo, 0, 2147483647)) erroresLocales.stock_minimo = 'Ingresa un entero entre 0 y 2147483647.';
    if (editarPrecios && !importeValido(datos.precio_compra, 0)) erroresLocales.precio_compra = 'Ingresa un monto desde S/ 0, con hasta dos decimales.';
    if (editarPrecios && !importeValido(datos.precio_venta, 0.01)) erroresLocales.precio_venta = 'Ingresa un monto mayor que cero, con hasta dos decimales.';
    setErrores(erroresLocales);
    if (Object.keys(erroresLocales).length) return;

    setGuardando(true);
    try {
      await onGuardar({
        sku: sku.toUpperCase(), nombre, categoria_id: Number(datos.categoria_id), stock_minimo: Number(datos.stock_minimo),
        ...extras,
        ...(editarPrecios ? { precio_compra: Number(datos.precio_compra), precio_venta: Number(datos.precio_venta) } : {}),
      });
    } catch (error) {
      setErrores(error.campos ?? (error.status === 409 ? { sku: error.message } : {}));
      toast.error(error.message);
    } finally {
      setGuardando(false);
    }
  }

  if (categorias.cargando) return <TablaCargando filas={3} columnas={2} />;
  if (categorias.error) return <EstadoError mensaje={categorias.error.message} onReintentar={categorias.recargar} />;
  if (!categorias.datos.length) return <EstadoVacio titulo="Registra una categoría primero"
    descripcion="Cada producto debe estar asociado a una categoría."
    accion={<Button asChild variant="outline"><Link href="/categorias">Ir a categorías</Link></Button>} />;

  return (
    <form onSubmit={enviar} noValidate className="grid items-start gap-4 xl:grid-cols-[1fr_18rem]">
      <div className="grid min-w-0 gap-4">
        <fieldset disabled={guardando} className="grid gap-4 rounded-2xl border border-border bg-card p-5 sm:grid-cols-2">
          <legend className="px-2 font-display text-lg font-semibold">Identificación</legend>
          <CampoInventario etiqueta="Nombre" maxLength={150} required {...campo('nombre')} />
          <CampoInventario etiqueta="SKU" maxLength={30} ayuda="Usa letras, números y guiones." required {...campo('sku')} />
          <CampoInventario etiqueta="Categoría" required {...campo('categoria_id')}>
            <option value="">Selecciona una categoría</option>
            {categorias.datos.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
          </CampoInventario>
        </fieldset>
        <fieldset disabled={guardando} className="grid gap-4 rounded-2xl border border-border bg-card p-5 sm:grid-cols-2">
          <legend className="px-2 font-display text-lg font-semibold">Datos para el catálogo</legend>
          <CampoInventario etiqueta="Marca" maxLength={60} {...campo('marca')} />
          <CampoInventario etiqueta="Código de fabricante" maxLength={60} {...campo('codigo_fabricante')} />
          <CampoInventario etiqueta="GTIN (EAN o UPC)" inputMode="numeric" maxLength={14} ayuda="Conserva los ceros iniciales." {...campo('gtin')} />
          <CampoInventario etiqueta="URL de la foto" type="url" maxLength={500} placeholder="https://..." {...campo('imagen_url')} />
        </fieldset>
        <fieldset disabled={guardando} className="grid gap-4 rounded-2xl border border-border bg-card p-5 sm:grid-cols-2">
          <legend className="px-2 font-display text-lg font-semibold">{editarPrecios ? 'Stock y precios' : 'Control de stock'}</legend>
          <div className="sm:col-span-2">
            <CampoInventario etiqueta="Stock mínimo" ayuda="La alerta aparece al llegar a este mínimo." type="number" min="0" step="1" required {...campo('stock_minimo')} />
          </div>
          {editarPrecios && (
            <>
              <CampoInventario etiqueta="Precio de compra (S/)" type="number" min="0" step="0.01" required {...campo('precio_compra')} />
              <CampoInventario etiqueta="Precio de venta (S/)" type="number" min="0.01" step="0.01" required {...campo('precio_venta')} />
            </>
          )}
          {bajoCosto && <p role="status" className="flex gap-2 rounded-lg bg-warning/10 p-3 text-sm text-warning sm:col-span-2">
            <TriangleAlert className="size-4 shrink-0" aria-hidden="true" /> El precio de venta está por debajo del precio de compra.
          </p>}
        </fieldset>
      </div>
      <aside className="rounded-2xl border border-border bg-muted p-5 xl:sticky xl:top-20">
        <p className="flex items-center gap-2 font-semibold"><Info className="size-4 text-accent-foreground" aria-hidden="true" /> Existencias</p>
        <p className="mt-2 text-sm text-muted-foreground">
          {producto ? 'El stock se actualiza con compras, ventas y ajustes.' : 'El producto empieza con cero unidades. Registra una compra o un ajuste para sumar stock.'}
        </p>
        <div className="mt-5 flex flex-wrap gap-2 border-t border-border pt-4">
          <Button type="submit" className="rounded-lg normal-case tracking-normal" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar producto'}</Button>
          <Button type="button" className="rounded-lg" variant="outline" onClick={onCancelar} disabled={guardando}>Cancelar</Button>
        </div>
      </aside>
    </form>
  );
}
