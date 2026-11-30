'use client';

// Caja: nueva venta. Izquierda, el buscador de productos; derecha, un panel fijo con el
// carrito, el cliente, el comprobante, los totales y el pago. En pantallas pequeñas, una columna.
//
// "Cobrar": primero POST /pagos/simular; si se aprueba, POST /ventas con solo cliente_id,
// tipo_comprobante, metodo_pago, referencia_pago e items { producto_id, cantidad }.
// Nunca se mandan precios: el servidor los calcula. Si el pago se rechaza no se crea la venta.

import { useCallback, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CircleCheck, TriangleAlert } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { BuscadorProductos } from '@/components/ventas/BuscadorProductos';
import { CarritoCaja } from '@/components/ventas/CarritoCaja';
import { PanelPago } from '@/components/ventas/PanelPago';
import { SelectorCliente } from '@/components/ventas/SelectorCliente';
import { formatearSoles } from '@/lib/formato';
import { simularPago } from '@/services/pagos.service';
import { crearVenta } from '@/services/ventas.service';

const redondear = (valor) => Math.round(valor * 100) / 100;

export function Caja() {
  const router = useRouter();
  const [items, setItems] = useState([]);
  const [cliente, setCliente] = useState(null);
  const [tipo, setTipo] = useState('boleta');
  const [metodo, setMetodo] = useState('efectivo');
  const [recibido, setRecibido] = useState('');
  const [referencia, setReferencia] = useState('');
  const [errores, setErrores] = useState({});
  const [errorVenta, setErrorVenta] = useState('');
  const [cobrando, setCobrando] = useState(false);
  const [ventaCreada, setVentaCreada] = useState(null); // { id, serie_numero } cuando la venta ya se registró
  const enCurso = useRef(false); // evita dos cobros por doble clic antes de que React actualice `cobrando`

  const puedeFactura = cliente?.tipo_documento === 'RUC';
  const tipoFinal = tipo === 'factura' && puedeFactura ? 'factura' : 'boleta';

  const totales = useMemo(() => {
    const total = redondear(items.reduce((suma, i) => suma + i.cantidad * i.precio_venta, 0));
    const gravada = redondear(total / 1.18);
    return { total, gravada, igv: redondear(total - gravada) };
  }, [items]);

  const cantidades = useMemo(
    () => Object.fromEntries(items.map((i) => [i.producto_id, i.cantidad])),
    [items],
  );

  const elegirCliente = useCallback((elegido) => setCliente(elegido), []);

  function agregar(producto) {
    const existente = items.find((i) => i.producto_id === producto.id);
    if (existente && existente.cantidad >= producto.stock) {
      toast.error(`No hay más stock de ${producto.nombre}`);
      return;
    }
    setErrorVenta('');
    setItems((actuales) =>
      existente
        ? actuales.map((i) =>
            i.producto_id === producto.id ? { ...i, stock: producto.stock, cantidad: i.cantidad + 1 } : i,
          )
        : [
            ...actuales,
            {
              producto_id: producto.id,
              sku: producto.sku,
              nombre: producto.nombre,
              precio_venta: producto.precio_venta,
              stock: producto.stock,
              cantidad: 1,
            },
          ],
    );
  }

  function cambiarCantidad(productoId, cantidad) {
    setItems((actuales) =>
      actuales.map((i) => (i.producto_id === productoId ? { ...i, cantidad: Math.min(Math.max(cantidad, 1), i.stock) } : i)),
    );
  }

  function quitar(productoId) {
    setItems((actuales) => actuales.filter((i) => i.producto_id !== productoId));
  }

  function validar() {
    const encontrados = {};
    if (items.length === 0) encontrados.items = 'Agrega al menos un producto.';
    if (tipoFinal === 'factura' && !puedeFactura) encontrados.cliente = 'La factura necesita un cliente con RUC.';
    if (metodo === 'efectivo') {
      if (recibido === '' || Number.isNaN(Number(recibido))) encontrados.recibido = 'Escribe el monto recibido';
      else if (Number(recibido) < totales.total) encontrados.recibido = 'El monto recibido no cubre el total';
    }
    if (metodo === 'tarjeta' && !/^\d{13,19}$/.test(referencia)) {
      encontrados.referencia = 'La referencia debe tener de 13 a 19 dígitos';
    }
    return encontrados;
  }

  async function cobrar() {
    if (enCurso.current || ventaCreada) return;
    const encontrados = validar();
    setErrores(encontrados);
    setErrorVenta('');
    if (Object.keys(encontrados).length > 0) {
      if (encontrados.items) toast.error(encontrados.items);
      return;
    }

    enCurso.current = true;
    setCobrando(true);
    let venta;
    try {
      const pago = await simularPago({ metodo_pago: metodo, referencia_pago: referencia });
      if (!pago.aprobado) {
        setErrores({ pago: pago.mensaje });
        toast.error(pago.mensaje);
        return;
      }

      venta = await crearVenta({
        cliente_id: cliente?.id,
        tipo_comprobante: tipoFinal,
        metodo_pago: metodo,
        referencia_pago: referencia,
        items,
      });
    } catch (error) {
      const detalle = error.campos ? Object.values(error.campos).join(' · ') : '';
      if (error.campos?.referencia_pago) setErrores({ referencia: error.campos.referencia_pago });
      const mensaje = detalle && detalle !== error.message ? `${error.message}: ${detalle}` : error.message;
      // Sin conexión no sabemos si el servidor llegó a registrar la venta: no conviene reintentar a ciegas.
      setErrorVenta(
        error.status === 0 ? `${mensaje} Revisa el historial de ventas antes de volver a cobrar.` : mensaje,
      );
      toast.error(error.message || 'No se pudo registrar la venta');
      return;
    } finally {
      // Con la venta creada, el cobro no se vuelve a habilitar: solo queda ir al comprobante.
      if (!venta) {
        enCurso.current = false;
        setCobrando(false);
      }
    }

    // Desde aquí la venta ya existe: nada de lo que siga puede tratarse como un cobro fallido.
    setVentaCreada({ id: venta.id, serie_numero: venta.serie_numero });
    try {
      toast.success(`Venta ${venta.serie_numero} registrada`);
      router.push(`/ventas/${venta.id}`);
    } catch {
      // Si la navegación falla, queda visible el botón "Ver comprobante".
    }
  }

  const cantidadTotal = items.reduce((suma, i) => suma + i.cantidad, 0);

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,26rem)] lg:items-start">
      <section aria-labelledby="productos-caja" className="flex min-w-0 flex-col gap-3 rounded-2xl border border-border bg-card p-4">
        <h2 id="productos-caja" className="font-display text-xl font-semibold">Productos</h2>
        <a
          href="#carrito-caja"
          className="inline-flex min-h-10 items-center self-start rounded-lg border border-border px-3 text-sm text-accent-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring lg:hidden"
        >
          Ir al carrito ({cantidadTotal})
        </a>
        <BuscadorProductos cantidades={cantidades} onAgregar={agregar} />
      </section>

      <aside
        id="carrito-caja"
        aria-label="Venta actual"
        className="flex min-w-0 scroll-mt-20 flex-col gap-5 rounded-2xl border border-border bg-card p-4 sm:p-5 lg:sticky lg:top-20"
      >
        <h2 className="border-b border-border pb-3 font-display text-xl font-semibold">Venta actual</h2>
        <div className="flex flex-col gap-2">
          <Label>Carrito {items.length > 0 && `(${cantidadTotal})`}</Label>
          <CarritoCaja
            items={items}
            onCambiarCantidad={cambiarCantidad}
            onQuitar={quitar}
            deshabilitado={cobrando}
          />
          {errores.items && <p className="text-sm text-destructive">{errores.items}</p>}
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="buscar-cliente">Cliente {tipoFinal === 'boleta' && '(opcional)'}</Label>
          <SelectorCliente cliente={cliente} onSeleccionar={elegirCliente} deshabilitado={cobrando} />
          {errores.cliente && <p className="text-sm text-destructive">{errores.cliente}</p>}
        </div>

        <PanelPago
          tipo={tipoFinal}
          onTipo={setTipo}
          puedeFactura={puedeFactura}
          metodo={metodo}
          onMetodo={(nuevo) => {
            setMetodo(nuevo);
            setErrores({});
          }}
          recibido={recibido}
          onRecibido={(valor) => {
            setRecibido(valor);
            setErrores((e) => ({ ...e, recibido: undefined }));
          }}
          referencia={referencia}
          onReferencia={(valor) => {
            setReferencia(valor);
            setErrores((e) => ({ ...e, referencia: undefined, pago: undefined }));
          }}
          totales={totales}
          errores={errores}
          deshabilitado={cobrando}
        />

        {ventaCreada && (
          <div
            role="status"
            className="flex flex-col gap-3 rounded-xl border border-primary/40 bg-primary/10 p-3 text-sm"
          >
            <p className="flex items-center gap-2 font-medium">
              <CircleCheck className="size-4 shrink-0 text-accent-foreground" aria-hidden="true" />
              Venta {ventaCreada.serie_numero} registrada
            </p>
            <Button asChild variant="outline" size="sm">
              <Link href={`/ventas/${ventaCreada.id}`}>Ver comprobante</Link>
            </Button>
          </div>
        )}

        {(errores.pago || errorVenta) && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-sm"
          >
            <TriangleAlert className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden="true" />
            <p>{errores.pago || errorVenta}</p>
          </div>
        )}

        <Button type="button" size="lg" className="h-auto min-h-12 whitespace-normal rounded-lg px-4 normal-case tracking-normal" onClick={cobrar} disabled={cobrando || Boolean(ventaCreada) || items.length === 0}>
          {ventaCreada ? 'Venta registrada' : cobrando ? 'Cobrando…' : `Cobrar ${formatearSoles(totales.total)}`}
        </Button>
      </aside>
    </div>
  );
}
