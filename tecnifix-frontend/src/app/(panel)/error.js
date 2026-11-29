'use client';

import { EstadoPagina } from '@/components/errores/EstadoPagina';
import { destinosError } from '@/components/errores/codigos';

export default function ErrorPanel({ reset }) {
  return <EstadoPagina codigo={500} integrada reintentar={reset} acciones={[destinosError.panel]} />;
}
