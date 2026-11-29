'use client';

// Filtro de fechas de /reportes: "Desde", "Hasta", botón "Aplicar" y atajos (hoy, 7 días, 30 días, mes).
// Valida en el navegador como el contrato (docs/API.md): desde no puede ser posterior a hasta
// y el rango no puede pasar de 366 días. Solo avisa con onAplicar({ desde, hasta }) si es válido.

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { diasEntre, esDiaValido, hoyLima, inicioDeMes, sumarDias } from '@/services/fechas-lima';

export const MAXIMO_DIAS = 366;

// Devuelve el texto del error, o '' si el rango es válido.
export function validarRango(desde, hasta) {
  if (!esDiaValido(desde) || !esDiaValido(hasta)) return 'Elige las dos fechas.';
  if (desde > hasta) return 'La fecha "Desde" no puede ser posterior a "Hasta".';
  if (diasEntre(desde, hasta) + 1 > MAXIMO_DIAS) return `El rango no puede pasar de ${MAXIMO_DIAS} días.`;
  return '';
}

function atajos() {
  const hoy = hoyLima();
  return [
    { texto: 'Hoy', desde: hoy, hasta: hoy },
    { texto: 'Últimos 7 días', desde: sumarDias(hoy, -6), hasta: hoy },
    { texto: 'Últimos 30 días', desde: sumarDias(hoy, -29), hasta: hoy },
    { texto: 'Este mes', desde: inicioDeMes(hoy), hasta: hoy },
  ];
}

export function FiltroRango({ rango, onAplicar, deshabilitado = false }) {
  const [desde, setDesde] = useState(rango.desde);
  const [hasta, setHasta] = useState(rango.hasta);
  const [error, setError] = useState('');

  function aplicar(nuevoDesde, nuevoHasta) {
    const problema = validarRango(nuevoDesde, nuevoHasta);
    setError(problema);
    if (!problema) onAplicar({ desde: nuevoDesde, hasta: nuevoHasta });
  }

  function elegirAtajo(atajo) {
    setDesde(atajo.desde);
    setHasta(atajo.hasta);
    aplicar(atajo.desde, atajo.hasta);
  }

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        aplicar(desde, hasta);
      }}
      className="mb-6 flex flex-col gap-3"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="reporte-desde">Desde</Label>
          <Input
            id="reporte-desde"
            type="date"
            value={desde}
            onChange={(e) => {
              setDesde(e.target.value);
              setError('');
            }}
            aria-invalid={!!error}
            aria-describedby={error ? 'reporte-rango-error' : undefined}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="reporte-hasta">Hasta</Label>
          <Input
            id="reporte-hasta"
            type="date"
            value={hasta}
            onChange={(e) => {
              setHasta(e.target.value);
              setError('');
            }}
            aria-invalid={!!error}
            aria-describedby={error ? 'reporte-rango-error' : undefined}
          />
        </div>
        <Button type="submit" disabled={deshabilitado}>
          Aplicar
        </Button>
      </div>

      {error && (
        <p id="reporte-rango-error" role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="flex flex-wrap gap-2" role="group" aria-label="Atajos de fechas">
        {atajos().map((atajo) => {
          const activo = rango.desde === atajo.desde && rango.hasta === atajo.hasta;
          return (
            <Button
              key={atajo.texto}
              type="button"
              size="sm"
              variant={activo ? 'secondary' : 'outline'}
              aria-pressed={activo}
              onClick={() => elegirAtajo(atajo)}
            >
              {atajo.texto}
            </Button>
          );
        })}
      </div>
    </form>
  );
}
