'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { CampoInventario } from '@/components/inventario/CampoInventario';
import { cargarOpciones, useConsulta } from '@/components/inventario/useConsulta';
import { enteroValido, importeValido } from '@/components/inventario/validacion';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EncabezadoPagina } from '@/components/ui/encabezado-pagina';
import { EstadoError, EstadoVacio, TablaCargando } from '@/components/ui/estados';
import { formatearSoles } from '@/lib/formato';
import { crearCompra } from '@/services/compras.service';
import { listarProductos } from '@/services/productos.service';
import { listarProveedores } from '@/services/proveedores.service';

const opcionesCompra = async () => {
  const [proveedores, productos] = await Promise.all([
    cargarOpciones(listarProveedores), cargarOpciones(listarProductos),
  ]);
  return { proveedores, productos: productos.filter((p) => p.activo) };
};

const lineaNueva = (clave) => ({ clave, producto_id: '', cantidad: '1', costo_unitario: '' });

function subtotalCentimos({ cantidad, costo_unitario }) {
  if (!enteroValido(cantidad, 1, 1000000) || !importeValido(costo_unitario, 0.01)) return 0;
  return Number(cantidad) * Math.round(Number(costo_unitario) * 100);
}

export default function NuevaCompraPage() {
  const router = useRouter();
  const opciones = useConsulta(opcionesCompra);
  const [proveedorId, setProveedorId] = useState('');
  const [lineas, setLineas] = useState(() => [lineaNueva(1)]);
  const siguienteLinea = useRef(2);
  const [errores, setErrores] = useState({});
  const [guardando, setGuardando] = useState(false);
  const total = lineas.reduce((suma, linea) => suma + subtotalCentimos(linea), 0) / 100;

  function cambiarLinea(clave, campo, valor) {
    setLineas((actuales) => actuales.map((linea) => linea.clave === clave ? { ...linea, [campo]: valor } : linea));
    setErrores({});
  }

  function agregarLinea() {
    const clave = siguienteLinea.current++;
    setLineas([...lineas, lineaNueva(clave)]);
  }

  function quitarLinea(clave) {
    setLineas(lineas.filter((linea) => linea.clave !== clave));
    setErrores({});
  }

  async function enviar(e) {
    e.preventDefault();
    const locales = {};
    const vistos = new Set();
    if (!proveedorId) locales.proveedor_id = 'Selecciona un proveedor.';
    lineas.forEach((linea, indice) => {
      const { producto_id, cantidad, costo_unitario } = linea;
      const prefijo = `items.${indice}.`;
      if (!producto_id || vistos.has(producto_id)) locales[prefijo + 'producto_id'] = producto_id
        ? 'El producto ya está en otra línea.' : 'Selecciona un producto.';
      vistos.add(producto_id);
      if (!enteroValido(cantidad, 1, 1000000)) locales[prefijo + 'cantidad'] = 'Ingresa de 1 a 1 000 000 unidades.';
      if (!importeValido(costo_unitario, 0.01)) locales[prefijo + 'costo_unitario'] = 'Ingresa un monto mayor que cero, con hasta dos decimales.';
    });
    if (total > 99999999.99) locales.items = 'El total de la compra excede el máximo permitido.';
    setErrores(locales);
    if (Object.keys(locales).length) return;

    setGuardando(true);
    try {
      const compra = await crearCompra({
        proveedor_id: Number(proveedorId),
        items: lineas.map(({ producto_id, cantidad, costo_unitario }) => ({
          producto_id: Number(producto_id), cantidad: Number(cantidad), costo_unitario: Number(costo_unitario),
        })),
      });
      toast.success('Compra registrada');
      router.replace(`/compras/${compra.id}`);
    } catch (error) {
      setErrores(error.campos ?? {});
      toast.error(error.message);
      setGuardando(false);
    }
  }

  return (
    <>
      <EncabezadoPagina titulo="Nueva compra" descripcion="Registra los productos recibidos para actualizar el stock.">
        <Button asChild variant="outline"><Link href="/compras">Volver a compras</Link></Button>
      </EncabezadoPagina>
      {opciones.cargando && <TablaCargando filas={3} columnas={3} />}
      {opciones.error && <EstadoError mensaje={opciones.error.message} onReintentar={opciones.recargar} />}
      {opciones.datos && (!opciones.datos.proveedores.length || !opciones.datos.productos.length
        ? <EstadoVacio titulo="Faltan datos para registrar una compra"
            descripcion="Registra al menos un proveedor y un producto activo." />
        : (
          <Card>
            <CardContent className="pt-6">
              <form onSubmit={enviar} noValidate className="space-y-6">
                <fieldset disabled={guardando} className="space-y-5">
                  <div className="max-w-md">
                    <CampoInventario id="compra-proveedor" etiqueta="Proveedor" value={proveedorId} error={errores.proveedor_id} required
                      onChange={(e) => setProveedorId(e.target.value)}>
                      <option value="">Selecciona un proveedor</option>
                      {opciones.datos.proveedores.map((p) => <option value={p.id} key={p.id}>{p.razon_social}</option>)}
                    </CampoInventario>
                  </div>
                  {lineas.map((linea, indice) => (
                    <fieldset key={linea.clave} className="grid gap-4 rounded-lg border border-border p-4 sm:grid-cols-2 xl:grid-cols-[2fr_1fr_1fr_auto]">
                      <legend className="px-1 text-sm font-semibold">Producto {indice + 1}</legend>
                      <CampoInventario id={`producto-${linea.clave}`} etiqueta="Producto" value={linea.producto_id} required
                        error={errores[`items.${indice}.producto_id`]} onChange={(e) => cambiarLinea(linea.clave, 'producto_id', e.target.value)}>
                        <option value="">Selecciona un producto</option>
                        {opciones.datos.productos.map((p) => (
                          <option key={p.id} value={p.id}
                            disabled={lineas.some((otra) => otra.clave !== linea.clave && Number(otra.producto_id) === p.id)}>
                            {p.sku} · {p.nombre}
                          </option>
                        ))}
                      </CampoInventario>
                      <CampoInventario id={`cantidad-${linea.clave}`} etiqueta="Cantidad" type="number" min="1" step="1" required
                        value={linea.cantidad} error={errores[`items.${indice}.cantidad`]} onChange={(e) => cambiarLinea(linea.clave, 'cantidad', e.target.value)} />
                      <CampoInventario id={`costo-${linea.clave}`} etiqueta="Costo unitario (S/)" type="number" min="0.01" step="0.01" required
                        value={linea.costo_unitario} error={errores[`items.${indice}.costo_unitario`]}
                        onChange={(e) => cambiarLinea(linea.clave, 'costo_unitario', e.target.value)} />
                      <div className="flex flex-wrap items-center gap-2 self-end">
                        <span className="text-sm tabular-nums">Subtotal {formatearSoles(subtotalCentimos(linea) / 100)}</span>
                        {lineas.length > 1 && <Button type="button" size="sm" variant="outline"
                          aria-label={`Quitar producto ${indice + 1}`} onClick={() => quitarLinea(linea.clave)}>Quitar</Button>}
                      </div>
                    </fieldset>
                  ))}
                  <Button type="button" variant="outline" onClick={agregarLinea}
                    disabled={lineas.length >= Math.min(100, opciones.datos.productos.length)}>Agregar producto</Button>
                  {errores.items && <p className="text-sm text-destructive" role="alert">{errores.items}</p>}
                </fieldset>
                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-4">
                  <p aria-live="polite" className="font-display text-lg font-semibold">Total {formatearSoles(total)}</p>
                  <Button type="submit" disabled={guardando}>{guardando ? 'Registrando…' : 'Registrar compra'}</Button>
                </div>
              </form>
            </CardContent>
          </Card>
        ))}
    </>
  );
}
