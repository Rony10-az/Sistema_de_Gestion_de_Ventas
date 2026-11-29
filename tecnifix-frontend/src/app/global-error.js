'use client';

import { EstadoPagina } from '@/components/errores/EstadoPagina';

export default function ErrorGlobal({ reset }) {
  return (
    <html lang="es">
      <head><title>Error de aplicación | TecniFix</title></head>
      <body style={{ margin: 0 }}>
        <EstadoPagina codigo={500} reintentar={reset} />
      </body>
    </html>
  );
}
