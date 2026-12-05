'use client';

import { useRef, useState } from 'react';
import { LoaderCircle } from 'lucide-react';
import { toast } from 'sonner';
import { crearReserva, DEMO_TIENDA } from '../../services/tienda.service';

const CAMPOS = [
  { id: 'nombre', etiqueta: 'Nombre', maxLength: 150, autoComplete: 'name' },
  { id: 'documento', etiqueta: 'DNI o RUC', maxLength: 11, inputMode: 'numeric' },
  { id: 'telefono', etiqueta: 'Celular', maxLength: 9, inputMode: 'numeric', autoComplete: 'tel-national' },
];

export function FormularioReserva({ items, alReservar, enviando, alCambiarEnvio }) {
  const [datos, setDatos] = useState({ nombre: '', documento: '', telefono: '' });
  const [errores, setErrores] = useState({});
  const [mensaje, setMensaje] = useState('');
  const ocupado = useRef(false);

  async function enviar(evento) {
    evento.preventDefault();
    if (ocupado.current) return;

    const limpios = Object.fromEntries(Object.entries(datos).map(([k, v]) => [k, v.trim()]));
    const invalidos = {};
    if (limpios.nombre.length < 3) invalidos.nombre = 'Escribe al menos 3 caracteres.';
    if (!/^(\d{8}|\d{11})$/.test(limpios.documento)) invalidos.documento = 'Ingresa un DNI de 8 dígitos o RUC de 11.';
    if (!/^9\d{8}$/.test(limpios.telefono)) invalidos.telefono = 'Ingresa 9 dígitos, empezando con 9.';
    setErrores(invalidos);
    setMensaje('');
    if (Object.keys(invalidos).length) {
      evento.currentTarget.elements.namedItem(Object.keys(invalidos)[0])?.focus();
      return;
    }

    ocupado.current = true;
    alCambiarEnvio(true);
    try {
      const reserva = await crearReserva({
        ...limpios,
        items: items.map(({ producto, cantidad }) => ({ producto_id: producto.id, cantidad })),
      });
      if (DEMO_TIENDA) toast.success('Reserva de demostración completada');
      else toast.success(`Pedido reservado: ${reserva.codigo}`, { description: 'Menciona este código en la tienda. El pedido se paga al recogerlo.' });
      alReservar();
    } catch (error) {
      const campos = error.campos ?? {};
      setErrores(campos);
      setMensaje(Object.entries(campos).find(([id]) => id.startsWith('items'))?.[1] ?? error.message);
    } finally {
      ocupado.current = false;
      alCambiarEnvio(false);
    }
  }

  return (
    <form noValidate onSubmit={enviar} className="mt-4 flex flex-col gap-3">
      {DEMO_TIENDA && <p className="text-sm text-muted-foreground">Demostración. Usa datos ficticios para ensayar la reserva.</p>}
      {CAMPOS.map(({ id, etiqueta, ...atributos }) => (
        <div key={id}>
          <label htmlFor={`reserva-${id}`} className="text-sm text-white">{etiqueta}</label>
          <input
            id={`reserva-${id}`}
            name={id}
            {...atributos}
            required
            disabled={enviando}
            value={datos[id]}
            aria-invalid={Boolean(errores[id])}
            aria-describedby={errores[id] ? `error-reserva-${id}` : undefined}
            onChange={(evento) => setDatos({ ...datos, [id]: evento.target.value })}
            className="mt-1 h-11 w-full rounded-xl border border-white/15 bg-white/[0.04] px-3 text-sm text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          {errores[id] && <p id={`error-reserva-${id}`} role="alert" className="mt-1 text-sm text-rose-300">{errores[id]}</p>}
        </div>
      ))}
      {mensaje && <p role="alert" className="text-sm text-rose-300">{mensaje}</p>}
      <button type="submit" disabled={enviando} className="th-boton mt-2 !h-12 w-full">
        {enviando && <LoaderCircle className="size-4 motion-safe:animate-spin" aria-hidden="true" />}
        {enviando ? 'Reservando…' : 'Reservar pedido'}
      </button>
    </form>
  );
}
