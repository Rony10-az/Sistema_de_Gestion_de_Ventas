'use client';

// Franja de campaña con cuenta regresiva (se puede cerrar) y, debajo, la franja fina
// con mensajes que rotan y los datos de contacto. Los datos son de ejemplo.

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowRight, Gift, Mail, Phone, X } from 'lucide-react';
import { CONTACTO, MENSAJES } from '../../../mocks/tienda.mock';
import { useCuentaRegresiva } from './cuenta';

const CLAVE = 'tecnifix-anuncio-cerrado';
const dos = (n) => String(n).padStart(2, '0');

function Anuncio() {
  const [visible, setVisible] = useState(true);
  const cuenta = useCuentaRegresiva();

  useEffect(() => {
    try {
      if (sessionStorage.getItem(CLAVE)) setVisible(false);
    } catch {
      // Sin almacenamiento: la franja simplemente se muestra.
    }
  }, []);

  if (!visible) return null;
  const cerrar = () => {
    setVisible(false);
    try {
      sessionStorage.setItem(CLAVE, '1');
    } catch {
      // Se cierra igual.
    }
  };

  return (
    <div className="th-anuncio relative flex min-h-12 items-center justify-center gap-3 px-12 py-1.5 text-center text-[0.82rem] text-white">
      <Gift className="hidden size-5 text-[#f3d58f] sm:block" aria-hidden="true" />
      <p>
        <span className="hidden md:inline">Campaña navideña TecniFix: </span>
        {cuenta?.texto ?? 'ofertas de temporada'}
      </p>
      {cuenta && (
        <span className="rounded-full border border-[#e3bf68]/70 bg-black/35 px-3 py-1 font-mono text-xs font-bold tabular-nums" aria-label="Tiempo restante">
          {cuenta.dias} {cuenta.dias === 1 ? 'día' : 'días'} {dos(cuenta.horas)}:{dos(cuenta.minutos)}:{dos(cuenta.segundos)}
        </span>
      )}
      <Link
        href="/#temporada"
        className="hidden items-center gap-1.5 rounded-full bg-gradient-to-b from-[#f7e3a5] to-[#d9ac4f] px-4 py-1.5 font-display text-[0.68rem] font-bold uppercase tracking-[0.1em] text-[#2a1604] transition-transform hover:scale-105 sm:inline-flex"
      >
        Ver ofertas <ArrowRight className="size-3.5" aria-hidden="true" />
      </Link>
      <button type="button" onClick={cerrar} className="absolute right-3 rounded-full bg-black/25 p-1.5 hover:bg-black/45" aria-label="Cerrar anuncio">
        <X className="size-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}

function Franja() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI((n) => (n + 1) % MENSAJES.length), 3800);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="border-b border-white/[0.06] bg-black text-[0.75rem] text-[#b9bfce]">
      <div className="th-ancho flex h-[34px] items-center justify-between gap-4">
        <p className="flex min-w-0 items-center gap-2.5">
          <span className="size-1.5 shrink-0 animate-respirar rounded-full bg-primary shadow-[0_0_8px_hsl(var(--primary))]" aria-hidden="true" />
          <span key={i} className="th-cambio truncate">{MENSAJES[i]}</span>
        </p>
        <p className="hidden shrink-0 items-center gap-5 md:flex">
          <span className="flex items-center gap-2">
            <Phone className="size-3.5 text-primary" aria-hidden="true" /> {CONTACTO.telefono}
          </span>
          <span className="h-3 w-px bg-white/15" aria-hidden="true" />
          <span className="flex items-center gap-2">
            <Mail className="size-3.5 text-primary" aria-hidden="true" /> {CONTACTO.correo}
          </span>
        </p>
      </div>
    </div>
  );
}

export function BarraAnuncio() {
  return (
    <>
      <Anuncio />
      <Franja />
    </>
  );
}
