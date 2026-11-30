'use client';

// Página /ventas/[id]: comprobante de la venta. Solo el administrador puede anularla.

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, ReceiptText } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { EncabezadoInventario } from '@/components/inventario/EncabezadoInventario';
import { EstadoError, TablaCargando } from '@/components/ui/estados';
import { AnularVentaDialogo } from '@/components/ventas/AnularVentaDialogo';
import { BadgeEstadoVenta } from '@/components/ventas/BadgeEstadoVenta';
import { TablaComprobante } from '@/components/ventas/TablaComprobante';
import { useAuth } from '@/hooks/useAuth';
import { formatearFechaHoraLima } from '@/services/fechas-lima';
import { anularVenta, obtenerVenta } from '@/services/ventas.service';

const METODOS_PAGO = { efectivo: 'Efectivo', tarjeta: 'Tarjeta', yape: 'Yape' };
const TIPOS = { boleta: 'Boleta de venta', factura: 'Factura' };

function Dato({ etiqueta, valor, children }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{etiqueta}</dt>
      <dd className="break-words font-medium">{children ?? (valor || '—')}</dd>
    </div>
  );
}

export default function ComprobantePage() {
  const { id } = useParams();
  const { usuario } = useAuth();
  const [venta, setVenta] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      setVenta(await obtenerVenta(id));
    } catch (e) {
      setError(e);
    } finally {
      setCargando(false);
    }
  }, [id]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  // El diálogo muestra los errores (400, 409...) y se cierra solo si esto termina bien.
  async function anular(motivo) {
    const anulada = await anularVenta(id, motivo);
    setVenta(anulada);
    toast.success(`Venta ${anulada.serie_numero} anulada`);
  }

  const volver = (
    <Button asChild variant="ghost" size="sm" className="mb-2 -ml-2">
      <Link href="/ventas">
        <ArrowLeft aria-hidden="true" />
        Volver a ventas
      </Link>
    </Button>
  );

  if (cargando && !venta) {
    return (
      <>
        {volver}
        <TablaCargando filas={4} columnas={3} />
      </>
    );
  }

  if (error) {
    return (
      <>
        {volver}
        <EstadoError
          titulo={error.status === 404 ? 'Venta no encontrada' : 'No se pudo cargar la venta'}
          mensaje={error.message}
          onReintentar={cargar}
        />
      </>
    );
  }

  // El vendedor solo puede abrir sus propias ventas (la API real lo valida con el token).
  if (usuario?.rol === 'vendedor' && venta.vendedor_id !== usuario.id) {
    return (
      <>
        {volver}
        <EstadoError titulo="Venta no encontrada" mensaje="Esta venta no está entre las tuyas." />
      </>
    );
  }

  const puedeAnular = usuario?.rol === 'admin' && venta.estado === 'pagada';

  return (
    <>
      <EncabezadoInventario icono={ReceiptText} titulo={venta.serie_numero} descripcion={TIPOS[venta.tipo_comprobante]}
        volver={{ href: '/ventas', texto: 'Volver a ventas' }}>
        {puedeAnular && <AnularVentaDialogo serie={venta.serie_numero} onAnular={anular} />}
      </EncabezadoInventario>

      <Card className="mb-6 border-border bg-card">
        <CardHeader>
          <h2 className="font-display text-xl font-semibold">Datos del comprobante</h2>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Dato etiqueta="Comprobante" valor={venta.serie_numero} />
            <Dato etiqueta="Fecha" valor={formatearFechaHoraLima(venta.fecha)} />
            <Dato etiqueta="Estado">
              <BadgeEstadoVenta estado={venta.estado} />
            </Dato>
            <Dato etiqueta="Cliente">
              {venta.cliente_id ? (
                <Link href={`/clientes/${venta.cliente_id}`} className="hover:underline">
                  {venta.cliente_nombre}
                </Link>
              ) : (
                <span className="text-muted-foreground">Sin cliente</span>
              )}
            </Dato>
            <Dato etiqueta="Vendedor" valor={venta.vendedor_nombre} />
            <Dato etiqueta="Método de pago" valor={METODOS_PAGO[venta.metodo_pago]} />
            {venta.estado === 'anulada' && (
              <>
                <Dato etiqueta="Anulada el" valor={formatearFechaHoraLima(venta.anulada_en)} />
                <div className="sm:col-span-2">
                  <Dato etiqueta="Motivo de la anulación" valor={venta.motivo_anulacion || 'Sin motivo indicado'} />
                </div>
              </>
            )}
          </dl>
        </CardContent>
      </Card>

      <h2 className="mb-3 font-display text-2xl font-semibold">Productos de la venta</h2>
      <TablaComprobante venta={venta} />
    </>
  );
}
