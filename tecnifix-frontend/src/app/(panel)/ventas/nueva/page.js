// Página /ventas/nueva: la caja para registrar una venta (admin y vendedor).

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { EncabezadoPagina } from '@/components/ui/encabezado-pagina';
import { Caja } from '@/components/ventas/Caja';

export const metadata = { title: 'Nueva venta' };

export default function NuevaVentaPage() {
  return (
    <>
      <EncabezadoPagina titulo="Nueva venta" descripcion="Busca los productos, elige el cliente y cobra.">
        <Button variant="outline" asChild>
          <Link href="/ventas">Ver historial</Link>
        </Button>
      </EncabezadoPagina>
      <Caja />
    </>
  );
}
