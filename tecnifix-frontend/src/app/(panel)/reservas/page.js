'use client';

import { useCallback, useMemo, useState } from 'react';
import { Check, ClipboardList, RefreshCw, X } from 'lucide-react';
import { toast } from 'sonner';
import { EncabezadoInventario } from '@/components/inventario/EncabezadoInventario';
import { TablaInventario } from '@/components/inventario/TablaInventario';
import { useConsulta } from '@/components/inventario/useConsulta';
import { Badge } from '@/components/ui/badge';
import { Buscador } from '@/components/ui/buscador';
import { Button } from '@/components/ui/button';
import { formatearFechaHora } from '@/lib/formato';
import { USAR_MOCKS } from '@/lib/mock';
import { cambiarEstadoReserva, listarReservas } from '@/services/reservas.service';

const ESTADOS = { pendiente: 'Pendiente', atendida: 'Atendida', cancelada: 'Cancelada' };
const columnasBase = [
  { titulo: 'Reserva', principal: true, mostrar: (reserva) => <span className="font-mono font-medium">{reserva.codigo}</span> },
  { titulo: 'Fecha', mostrar: (reserva) => formatearFechaHora(reserva.fecha) },
  { titulo: 'Cliente', mostrar: (reserva) => (
    <div>
      <p>{reserva.nombre}</p>
      <p className="text-xs text-muted-foreground">{reserva.documento} · {reserva.telefono}</p>
    </div>
  ) },
  { titulo: 'Productos', mostrar: (reserva) => (
    <ul className="grid gap-1">
      {reserva.items.map((item) => <li key={item.producto_id}>{item.cantidad} × {item.nombre} <span className="text-xs text-muted-foreground">({item.sku})</span></li>)}
    </ul>
  ) },
  { titulo: 'Estado', mostrar: (reserva) => <Badge variant="outline">{ESTADOS[reserva.estado] ?? reserva.estado}</Badge> },
];

const MENSAJES = { atendida: 'Reserva marcada como atendida', cancelada: 'Reserva cancelada' };

export default function ReservasPage() {
  const [pagina, setPagina] = useState(1);
  const [buscar, setBuscar] = useState('');
  const consulta = useConsulta(useCallback(() => listarReservas({ buscar, pagina }), [buscar, pagina]));
  const [cambiando, setCambiando] = useState(null);
  const cambiar = useCallback(async (reserva, estado) => {
    if (estado === 'cancelada' && !window.confirm(`¿Cancelar la reserva ${reserva.codigo}?`)) return;
    setCambiando(reserva.id);
    try {
      await cambiarEstadoReserva(reserva.id, estado);
      toast.success(MENSAJES[estado]);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setCambiando(null);
      consulta.recargar();
    }
  }, [consulta]);
  const columnas = useMemo(() => [...columnasBase, {
    titulo: 'Acciones',
    mostrar: (reserva) => reserva.estado === 'pendiente' ? (
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" variant="outline" className="rounded-lg" disabled={cambiando === reserva.id} onClick={() => cambiar(reserva, 'atendida')}>
          <Check aria-hidden="true" /> Atender
        </Button>
        <Button type="button" size="sm" variant="outline" className="rounded-lg" disabled={cambiando === reserva.id} onClick={() => cambiar(reserva, 'cancelada')}>
          <X aria-hidden="true" /> Cancelar
        </Button>
      </div>
    ) : <span className="text-sm text-muted-foreground">—</span>,
  }], [cambiando, cambiar]);
  const aplicarBusqueda = useCallback((texto) => {
    setBuscar(texto.slice(0, 60));
    setPagina(1);
  }, []);

  return (
    <>
      <EncabezadoInventario titulo="Reservas" icono={ClipboardList} descripcion="Pedidos reservados en la tienda en línea. Se pagan y se recogen en la tienda física.">
        <Button type="button" variant="outline" onClick={consulta.recargar} disabled={consulta.cargando} className="rounded-lg">
          <RefreshCw aria-hidden="true" /> Actualizar
        </Button>
      </EncabezadoInventario>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4">
        <Buscador placeholder="Buscar por código, nombre o documento" onBuscar={aplicarBusqueda} />
        <span aria-live="polite" className="text-sm text-muted-foreground">
          {consulta.datos && `${consulta.datos.total} reservas`}
        </span>
      </div>
      <TablaInventario
        consulta={consulta}
        columnas={columnas}
        onCambiarPagina={setPagina}
        vacio={USAR_MOCKS ? 'Las reservas reales aparecen al conectar la API' : 'No se encontraron reservas'}
      />
    </>
  );
}
