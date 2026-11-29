'use client';

// Diálogo para anular una venta con un motivo opcional (de 5 a 200 caracteres).
// No llama a la API: recibe onAnular(motivo) → promesa; puede lanzar ApiError.
// Con el campo vacío, motivo llega como '' y no se envía nada. Se cierra solo si onAnular termina bien.

import { useState } from 'react';
import { Ban } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CampoFormulario } from '@/components/ui/campo-formulario';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog';

const MINIMO = 5;
const MAXIMO = 200;

function Formulario({ serie, onAnular, onCerrar }) {
  const [motivo, setMotivo] = useState('');
  const [error, setError] = useState('');
  const [anulando, setAnulando] = useState(false);

  async function enviar(evento) {
    evento.preventDefault();
    const texto = motivo.trim();
    if (texto && (texto.length < MINIMO || texto.length > MAXIMO)) {
      setError(`El motivo debe tener de ${MINIMO} a ${MAXIMO} caracteres`);
      return;
    }
    setAnulando(true);
    setError('');
    try {
      await onAnular(texto);
      onCerrar();
    } catch (e) {
      setError(e.campos?.motivo || e.message || 'No se pudo anular la venta');
    } finally {
      setAnulando(false);
    }
  }

  return (
    <form onSubmit={enviar} noValidate className="flex flex-col gap-4">
      <DialogHeader>
        <DialogTitle>¿Anular la venta {serie}?</DialogTitle>
        <DialogDescription>
          El comprobante quedará anulado, el stock de sus productos volverá a subir y esta acción no se puede deshacer.
        </DialogDescription>
      </DialogHeader>

      <CampoFormulario
        id="motivo-anulacion"
        etiqueta="Motivo (opcional)"
        error={error}
        ayuda={`De ${MINIMO} a ${MAXIMO} caracteres. ${motivo.trim().length}/${MAXIMO}`}
      >
        <textarea
          id="motivo-anulacion"
          rows={3}
          maxLength={MAXIMO + 50}
          value={motivo}
          onChange={(e) => {
            setMotivo(e.target.value);
            setError('');
          }}
          disabled={anulando}
          placeholder="Por ejemplo: el cliente devolvió el producto"
          aria-invalid={!!error}
          aria-describedby={error ? 'motivo-anulacion-error' : undefined}
          className="flex w-full resize-none rounded-xl border border-input bg-white/[0.03] px-3.5 py-2 text-base transition-colors placeholder:text-muted-foreground/70 hover:border-white/25 focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30 aria-[invalid=true]:border-destructive disabled:cursor-not-allowed disabled:opacity-50 md:text-sm"
        />
      </CampoFormulario>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCerrar} disabled={anulando}>
          Cancelar
        </Button>
        <Button type="submit" variant="destructive" disabled={anulando}>
          {anulando ? 'Anulando…' : 'Anular venta'}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function AnularVentaDialogo({ serie, onAnular }) {
  const [abierto, setAbierto] = useState(false);

  return (
    <Dialog open={abierto} onOpenChange={setAbierto}>
      <DialogTrigger asChild>
        <Button variant="destructive">
          <Ban aria-hidden="true" />
          Anular venta
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        {/* Se monta solo con el diálogo abierto: cada vez empieza con el motivo vacío. */}
        <Formulario serie={serie} onAnular={onAnular} onCerrar={() => setAbierto(false)} />
      </DialogContent>
    </Dialog>
  );
}
