import { TablaInventario } from '@/components/inventario/TablaInventario';
import { formatearNumero, formatearSoles } from '@/lib/formato';

const columnas = [
  { titulo: 'Producto', principal: true, mostrar: (item) => (
    <span>{item.nombre}{item.sku && <span className="block text-xs font-normal text-muted-foreground">{item.sku}</span>}</span>
  ) },
  { titulo: 'Cantidad', clase: 'md:text-right tabular-nums', mostrar: (item) => formatearNumero(item.cantidad) },
  { titulo: 'P. unitario (sin IGV)', clase: 'md:text-right tabular-nums', mostrar: (item) => formatearSoles(item.precio_unitario) },
  { titulo: 'Importe', clase: 'md:text-right tabular-nums', mostrar: (item) => formatearSoles(item.subtotal) },
];

export function TablaComprobante({ venta }) {
  const items = venta.items.map((item) => ({ ...item, id: item.producto_id }));
  return (
    <>
      <TablaInventario columnas={columnas} consulta={{ datos: { data: items } }} vacio="Esta venta no tiene productos" />
      <dl className="ml-auto mt-4 grid w-full max-w-sm grid-cols-2 gap-3 rounded-xl border border-border bg-accent p-4 text-sm">
        <dt className="text-muted-foreground">Operación gravada</dt>
        <dd className="text-right tabular-nums">{formatearSoles(venta.subtotal)}</dd>
        <dt className="text-muted-foreground">IGV (18 %)</dt>
        <dd className="text-right tabular-nums">{formatearSoles(venta.igv)}</dd>
        <dt className="border-t border-border pt-3 text-base font-semibold">Total</dt>
        <dd className="border-t border-border pt-3 text-right font-display text-xl font-semibold tabular-nums">{formatearSoles(venta.total)}</dd>
      </dl>
    </>
  );
}
