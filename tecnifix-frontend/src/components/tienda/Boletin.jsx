'use client';

// Formulario del boletín (demostración: no envía nada). Valida el correo en el navegador;
// cuando exista la ruta en el backend, el servidor deberá validarlo otra vez.

import { useId, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '../../lib/utils';

const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function Boletin({ apilado = false, className }) {
  const id = useId();
  const [correo, setCorreo] = useState('');
  const [error, setError] = useState('');

  const enviar = (e) => {
    e.preventDefault();
    const limpio = correo.trim();
    if (!limpio) return setError('Escribe tu correo.');
    if (limpio.length > 80 || !CORREO.test(limpio)) return setError('Escribe un correo válido, como nombre@dominio.com.');
    setError('');
    setCorreo('');
    toast.success('¡Anotado!', { description: 'Es una demostración: todavía no se envía ningún correo.' });
    return null;
  };

  return (
    <form onSubmit={enviar} noValidate className={cn('w-full', className)}>
      <div className={cn('flex gap-2', apilado ? 'flex-col' : 'flex-col sm:flex-row')}>
        <label htmlFor={id} className="sr-only">
          Tu correo
        </label>
        <input
          id={id}
          type="email"
          autoComplete="email"
          value={correo}
          maxLength={80}
          onChange={(e) => {
            setCorreo(e.target.value);
            setError('');
          }}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          placeholder="tu@correo.com"
          className="h-11 min-w-0 flex-1 rounded-full border border-white/10 bg-white/[0.04] px-5 text-sm text-white outline-none placeholder:text-muted-foreground focus:border-primary/70"
        />
        <button type="submit" className="th-boton th-boton-chico">
          Anotarme <ArrowRight className="th-flecha size-3.5" aria-hidden="true" />
        </button>
      </div>
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-2 text-left text-xs text-[#ff7b8e]">
          {error}
        </p>
      )}
    </form>
  );
}
