'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EstadoError, TablaCargando } from '@/components/ui/estados';
import { listarCategorias } from '@/services/categorias.service';
import { CampoInventario } from './CampoInventario';
import { cargarOpciones, useConsulta } from './useConsulta';
import { enteroValido, importeValido } from './validacion';

const consultarCategorias = () => cargarOpciones(listarCategorias);

export function FormularioProducto({ producto, editarPrecios, onGuardar, onCancelar }) {
  const [datos, setDatos] = useState({
    sku: producto?.sku ?? '', nombre: producto?.nombre ?? '', categoria_id: String(producto?.categoria_id ?? ''),
    stock_minimo: String(producto?.stock_minimo ?? ''), precio_compra: String(producto?.precio_compra ?? ''),
    precio_venta: String(producto?.precio_venta ?? ''),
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
    const erroresLocales = {};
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

  return (
    <Card>
      <CardContent className="pt-6">
        <form onSubmit={enviar} noValidate>
          <fieldset disabled={guardando} className="grid gap-5 sm:grid-cols-2">
            <CampoInventario etiqueta="SKU" maxLength={30} required {...campo('sku')} />
            <CampoInventario etiqueta="Nombre" maxLength={150} required {...campo('nombre')} />
            <CampoInventario etiqueta="Categoría" required {...campo('categoria_id')}>
              <option value="">Selecciona una categoría</option>
              {categorias.datos.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </CampoInventario>
            <CampoInventario etiqueta="Stock mínimo" type="number" min="0" step="1" required {...campo('stock_minimo')} />
            {editarPrecios && (
              <>
                <CampoInventario etiqueta="Precio de compra (S/)" type="number" min="0" step="0.01" required {...campo('precio_compra')} />
                <CampoInventario etiqueta="Precio de venta (S/)" type="number" min="0.01" step="0.01" required {...campo('precio_venta')} />
              </>
            )}
          </fieldset>
          {bajoCosto && <p role="status" className="mt-4 text-sm text-warning">El precio de venta está por debajo del precio de compra.</p>}
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" onClick={onCancelar} disabled={guardando}>Cancelar</Button>
            <Button type="submit" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar producto'}</Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
