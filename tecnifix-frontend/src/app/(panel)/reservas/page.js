'use client';

import { useCallback, useState } from 'react';
import { ClipboardList, RefreshCw } from 'lucide-react';
import { EncabezadoInventario } from '@/components/inventario/EncabezadoInventario';
import { TablaInventario } from '@/components/inventario/TablaInventario';
import { useConsulta } from '@/components/inventario/useConsulta';
import { Badge } from '@/components/ui/badge';
import { Buscador } from '@/components/ui/buscador';
import { Button } from '@/components/ui/button';
import { formatearFechaHora } from '@/lib/formato';
import { USAR_MOCKS } from '@/lib/mock';
import { listarReservas } from '@/services/reservas.service';

const ESTADOS = { pendiente: 'Pendiente', atendida: 'Atendida', cancelada: 'Cancelada' };
const columnas = [
  { titulo: 'Reserva', principal: true, mostrar: (reserva) => <span className="font-medium">Reserva #{reserva.id}</span> },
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

export default function ReservasPage() {
  const [pagina, setPagina] = useState(1);
  const [buscar, setBuscar] = useState('');
  const consulta = useConsulta(useCallback(() => listarReservas({ buscar, pagina }), [buscar, pagina]));
  const aplicarBusqueda = useCallback((texto) => {
    setBuscar(texto.slice(0, 60));
    setPagina(1);
  }, []);

  return (
    <>
      <EncabezadoInventario titulo="Reservas" icono={ClipboardList} descripcion="Consulta los pedidos para recoger en tienda.">
        <Button type="button" variant="outline" onClick={consulta.recargar} disabled={consulta.cargando} className="rounded-lg">
          <RefreshCw aria-hidden="true" /> Actualizar
        </Button>
      </EncabezadoInventario>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4">
        <Buscador placeholder="Buscar por nombre o documento" onBuscar={aplicarBusqueda} />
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
