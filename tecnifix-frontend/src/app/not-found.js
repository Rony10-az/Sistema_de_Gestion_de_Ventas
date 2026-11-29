import { EstadoPagina } from '@/components/errores/EstadoPagina';

export const metadata = { title: 'Página no encontrada' };

export default function NotFound() {
  return <EstadoPagina codigo={404} />;
}
