import { notFound } from 'next/navigation';
import { EstadoPagina } from '@/components/errores/EstadoPagina';
import { destinosError, erroresHttp } from '@/components/errores/codigos';

export function generateStaticParams() {
  return Object.keys(erroresHttp).map((codigo) => ({ codigo }));
}

export function generateMetadata({ params: { codigo } }) {
  return { title: erroresHttp[codigo]?.[0] ?? 'Página no encontrada' };
}

export default function VistaError({ params: { codigo } }) {
  if (!Object.hasOwn(erroresHttp, codigo)) notFound();
  if (codigo === '404' || codigo === '500') {
    return <EstadoPagina codigo={Number(codigo)} reintentar={codigo === '500'} />;
  }

  const acciones = [
    { href: '/errores', texto: 'Ver páginas de error' },
    codigo === '401' || codigo === '423' ? destinosError.login : destinosError.inicio,
  ];
  return <EstadoPagina codigo={codigo} acciones={acciones} />;
}
