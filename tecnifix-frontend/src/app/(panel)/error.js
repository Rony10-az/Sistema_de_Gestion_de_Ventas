'use client';

import { EstadoPagina } from '@/components/errores/EstadoPagina';
import { destinosError } from '@/components/errores/codigos';

export default function ErrorPanel() {
  return <EstadoPagina codigo={500} integrada reintentar={() => window.location.reload()} acciones={[destinosError.panel]} />;
}
