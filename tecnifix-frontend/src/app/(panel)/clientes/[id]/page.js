'use client';

// Página /clientes/[id]: ficha del cliente con su historial de ventas.

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, ContactRound, Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { BadgeEstadoVenta } from '@/components/ventas/BadgeEstadoVenta';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { ConfirmarDialogo } from '@/components/ui/confirmar-dialogo';
import { EncabezadoInventario } from '@/components/inventario/EncabezadoInventario';
import { TablaInventario } from '@/components/inventario/TablaInventario';
import { EstadoError, EstadoVacio, TablaCargando } from '@/components/ui/estados';
import { FormularioCliente } from '@/components/clientes/FormularioCliente';
import { useAuth } from '@/hooks/useAuth';
import { formatearSoles } from '@/lib/formato';
import {
  actualizarCliente, eliminarCliente, existeDocumento, listarVentasDeCliente, obtenerCliente,
} from '@/services/clientes.service';
import { formatearFechaLima } from '@/services/fechas-lima';

const LIMITE = 10;
const TIPOS = { boleta: 'Boleta', factura: 'Factura' };

function Dato({ etiqueta, valor }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{etiqueta}</dt>
      <dd className="break-words font-medium">{valor || '—'}</dd>
    </div>
  );
}

export default function FichaClientePage() {
  const { id } = useParams();
  const router = useRouter();
  const { usuario } = useAuth();
  const [cliente, setCliente] = useState(null);
  const [cargandoCliente, setCargandoCliente] = useState(true);
  const [errorCliente, setErrorCliente] = useState(null);

  const [pagina, setPagina] = useState(1);
  const [ventas, setVentas] = useState(null);
  const [cargandoVentas, setCargandoVentas] = useState(true);
  const [errorVentas, setErrorVentas] = useState(null);

  const [editando, setEditando] = useState(false);
  const [eliminando, setEliminando] = useState(false);
  const eliminacion = useRef(false);

  const cargarCliente = useCallback(async () => {
    setCargandoCliente(true);
    setErrorCliente(null);
    try {
      setCliente(await obtenerCliente(id));
    } catch (e) {
      setErrorCliente(e);
    } finally {
      setCargandoCliente(false);
    }
  }, [id]);

  const cargarVentas = useCallback(async () => {
    setCargandoVentas(true);
    setErrorVentas(null);
    try {
      setVentas(await listarVentasDeCliente(id, { pagina, limite: LIMITE }));
    } catch (e) {
      setErrorVentas(e);
    } finally {
      setCargandoVentas(false);
    }
  }, [id, pagina]);

  useEffect(() => {
    cargarCliente();
  }, [cargarCliente]);

  useEffect(() => {
    cargarVentas();
  }, [cargarVentas]);

  async function guardar(datos) {
    await actualizarCliente(id, datos);
    toast.success('Cliente actualizado');
    await cargarCliente();
  }

  // Solo admin. Si el cliente tiene ventas, la API responde 409 y se muestra su mensaje.
  async function eliminar() {
    if (eliminacion.current) return;
    eliminacion.current = true;
    setEliminando(true);
    try {
      await eliminarCliente(id);
      toast.success('Cliente eliminado');
      router.push('/clientes');
    } catch (e) {
      toast.error(e.message || 'No se pudo eliminar el cliente');
      eliminacion.current = false;
      setEliminando(false);
    }
  }

  const volver = (
    <Button asChild variant="ghost" size="sm" className="mb-2 -ml-2">
      <Link href="/clientes">
        <ArrowLeft aria-hidden="true" />
        Volver a clientes
      </Link>
    </Button>
  );

  if (cargandoCliente && !cliente) {
    return (
      <>
        {volver}
        <TablaCargando filas={3} columnas={2} />
      </>
    );
  }

  if (errorCliente) {
    return (
      <>
        {volver}
        <EstadoError
          titulo={errorCliente.status === 404 ? 'Cliente no encontrado' : 'No se pudo cargar el cliente'}
          mensaje={errorCliente.message}
          onReintentar={cargarCliente}
        />
      </>
    );
  }


  const columnas = [
    { titulo: 'Comprobante', principal: true, mostrar: (v) => (
      <Link href={'/ventas/' + v.id} className="font-semibold tabular-nums hover:text-accent-foreground hover:underline">
        {v.serie_numero || 'Venta #' + v.id}
      </Link>
    ) },
    { titulo: 'Tipo', mostrar: (v) => TIPOS[v.tipo_comprobante] ?? '—' },
    { titulo: 'Fecha', mostrar: (v) => formatearFechaLima(v.fecha) },
    { titulo: 'Total', clase: 'md:text-right tabular-nums', mostrar: (v) => formatearSoles(v.total) },
    { titulo: 'Estado', mostrar: (v) => <BadgeEstadoVenta estado={v.estado} /> },
  ];

  return (
    <>
      {volver}
      <EncabezadoInventario icono={ContactRound} titulo={cliente.nombre} descripcion={`${cliente.tipo_documento} ${cliente.documento}`}>
        <Button onClick={() => setEditando(true)}>
          <Pencil aria-hidden="true" />
          Editar
        </Button>
        {usuario?.rol === 'admin' && (
          <ConfirmarDialogo
            titulo={`¿Eliminar a ${cliente.nombre}?`}
            descripcion="Esta acción no se puede deshacer. Si el cliente tiene ventas registradas, no se podrá eliminar."
            textoConfirmar="Eliminar cliente"
            peligro
            onConfirmar={eliminar}
          >
            <Button variant="destructive" disabled={eliminando}>
              <Trash2 aria-hidden="true" />
              {eliminando ? 'Eliminando…' : 'Eliminar'}
            </Button>
          </ConfirmarDialogo>
        )}
      </EncabezadoInventario>

      <Card className="mb-6 border-border bg-card">
        <CardHeader>
          <h2 className="font-display text-xl font-semibold">Datos del cliente</h2>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-4 sm:grid-cols-2">
            <Dato etiqueta="Tipo de documento" valor={cliente.tipo_documento} />
            <Dato etiqueta="Documento" valor={cliente.documento} />
            <Dato etiqueta="Teléfono" valor={cliente.telefono} />
            <Dato etiqueta="Correo" valor={cliente.email} />
            <div className="sm:col-span-2">
              <Dato etiqueta="Dirección" valor={cliente.direccion} />
            </div>
          </dl>
        </CardContent>
      </Card>

      <h2 className="mb-3 font-display text-2xl font-semibold">Historial de ventas</h2>

      {cargandoVentas && <TablaCargando columnas={5} filas={3} />}

      {!cargandoVentas && errorVentas && <EstadoError mensaje={errorVentas.message} onReintentar={cargarVentas} />}

      {!cargandoVentas && !errorVentas && ventas?.data.length === 0 && (
        <EstadoVacio titulo="Sin ventas" descripcion="Este cliente todavía no tiene compras registradas." />
      )}

      {!cargandoVentas && !errorVentas && ventas?.data.length > 0 && (
        <TablaInventario columnas={columnas} consulta={{ datos: ventas }} onCambiarPagina={setPagina} />
      )}

      <FormularioCliente
        open={editando}
        onOpenChange={setEditando}
        cliente={cliente}
        onGuardar={guardar}
        verificarDocumento={existeDocumento}
      />
    </>
  );
}
