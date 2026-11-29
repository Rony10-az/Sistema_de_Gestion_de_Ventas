'use client';

// Comprobante, totales y pago de la caja. Es presentacional: el estado vive en Caja.
// La factura solo se puede elegir si el cliente tiene RUC.

import { Banknote, CreditCard, Smartphone } from 'lucide-react';
import { CampoFormulario } from '@/components/ui/campo-formulario';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { formatearSoles } from '@/lib/formato';
import { cn } from '@/lib/utils';

const METODOS = [
  { valor: 'efectivo', texto: 'Efectivo', Icono: Banknote },
  { valor: 'tarjeta', texto: 'Tarjeta', Icono: CreditCard },
  { valor: 'yape', texto: 'Yape', Icono: Smartphone },
];

function Opcion({ activa, deshabilitada, onClick, children }) {
  return (
    <button
      type="button"
      aria-pressed={activa}
      disabled={deshabilitada}
      onClick={onClick}
      className={cn(
        'flex flex-1 items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50',
        activa ? 'border-primary bg-primary/15 text-white' : 'border-white/15 hover:border-white/30 hover:bg-white/[0.06]',
      )}
    >
      {children}
    </button>
  );
}

export function PanelPago({
  tipo, onTipo, puedeFactura, metodo, onMetodo, recibido, onRecibido, referencia, onReferencia,
  totales, errores, deshabilitado,
}) {
  const recibidoNumero = Number(recibido);
  const vuelto = recibido === '' ? null : Math.round((recibidoNumero - totales.total) * 100) / 100;

  return (
    <>
      <div className="flex flex-col gap-2">
        <Label>Comprobante</Label>
        <div className="flex gap-2">
          <Opcion activa={tipo === 'boleta'} deshabilitada={deshabilitado} onClick={() => onTipo('boleta')}>
            Boleta
          </Opcion>
          <Opcion
            activa={tipo === 'factura'}
            deshabilitada={deshabilitado || !puedeFactura}
            onClick={() => onTipo('factura')}
          >
            Factura
          </Opcion>
        </div>
        {!puedeFactura && (
          <p className="text-xs text-muted-foreground">La factura necesita un cliente con RUC.</p>
        )}
      </div>

      <dl className="grid grid-cols-2 gap-2 rounded-xl border border-white/10 bg-white/[0.02] p-3 text-sm">
        <dt className="text-muted-foreground">Operación gravada</dt>
        <dd className="text-right tabular-nums">{formatearSoles(totales.gravada)}</dd>
        <dt className="text-muted-foreground">IGV (18 %)</dt>
        <dd className="text-right tabular-nums">{formatearSoles(totales.igv)}</dd>
        <dt className="border-t border-white/10 pt-2 font-semibold">Total</dt>
        <dd className="border-t border-white/10 pt-2 text-right font-display text-xl font-semibold tabular-nums">
          {formatearSoles(totales.total)}
        </dd>
      </dl>

      <div className="flex flex-col gap-2">
        <Label>Método de pago</Label>
        <div className="flex gap-2">
          {METODOS.map(({ valor, texto, Icono }) => (
            <Opcion key={valor} activa={metodo === valor} deshabilitada={deshabilitado} onClick={() => onMetodo(valor)}>
              <Icono className="size-4" aria-hidden="true" />
              {texto}
            </Opcion>
          ))}
        </div>
      </div>

      {metodo === 'efectivo' && (
        <div className="flex flex-col gap-2">
          <CampoFormulario id="monto-recibido" etiqueta="Monto recibido" error={errores.recibido}>
            <Input
              id="monto-recibido"
              type="number"
              inputMode="decimal"
              min={0}
              step="0.10"
              value={recibido}
              onChange={(e) => onRecibido(e.target.value)}
              disabled={deshabilitado}
              aria-invalid={!!errores.recibido}
              aria-describedby={errores.recibido ? 'monto-recibido-error' : undefined}
            />
          </CampoFormulario>
          {vuelto !== null && (
            <p className={cn('text-sm tabular-nums', vuelto < 0 ? 'text-destructive' : 'text-muted-foreground')}>
              {vuelto < 0 ? `Faltan ${formatearSoles(-vuelto)}` : `Vuelto: ${formatearSoles(vuelto)}`}
            </p>
          )}
        </div>
      )}

      {metodo === 'tarjeta' && (
        <CampoFormulario
          id="referencia-pago"
          etiqueta="Referencia de la tarjeta"
          error={errores.referencia}
          ayuda="Entre 13 y 19 dígitos, solo números."
        >
          <Input
            id="referencia-pago"
            inputMode="numeric"
            maxLength={19}
            value={referencia}
            onChange={(e) => onReferencia(e.target.value.replace(/\D/g, ''))}
            disabled={deshabilitado}
            autoComplete="off"
            aria-invalid={!!errores.referencia}
            aria-describedby={errores.referencia ? 'referencia-pago-error' : undefined}
          />
        </CampoFormulario>
      )}

      {metodo === 'yape' && <p className="text-sm text-muted-foreground">El pago con Yape se aprueba al cobrar.</p>}
    </>
  );
}
