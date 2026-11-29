'use client';

import { EstadoPagina } from '@/components/errores/EstadoPagina';

export default function ErrorRaiz() {
  return <EstadoPagina codigo={500} reintentar={() => window.location.reload()} />;
}
