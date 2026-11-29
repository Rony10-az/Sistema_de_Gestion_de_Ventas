'use client';

import { EstadoPagina } from '@/components/errores/EstadoPagina';

export default function ErrorPanel() {
  return <EstadoPagina codigo={500} integrada reintentar />;
}
