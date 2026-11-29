'use client';

import { EstadoPagina } from '@/components/errores/EstadoPagina';

export default function ErrorRaiz({ reset }) {
  return <EstadoPagina codigo={500} reintentar={reset} />;
}
