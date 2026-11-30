// Página /ventas/nueva: la caja para registrar una venta (admin y vendedor).

import Link from 'next/link';
import { ShoppingBasket } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EncabezadoInventario } from '@/components/inventario/EncabezadoInventario';
import { Caja } from '@/components/ventas/Caja';

export const metadata = { title: 'Nueva venta' };

export default function NuevaVentaPage() {
  return (
    <>
      <EncabezadoInventario icono={ShoppingBasket} titulo="Nueva venta"
        descripcion="Selecciona productos y revisa el total antes de confirmar el cobro.">
        <Button variant="outline" className="rounded-lg" asChild><Link href="/ventas">Ver historial</Link></Button>
      </EncabezadoInventario>
      <Caja />
    </>
  );
}
