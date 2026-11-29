'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { FormularioProducto } from '@/components/inventario/FormularioProducto';
import { Button } from '@/components/ui/button';
import { EncabezadoPagina } from '@/components/ui/encabezado-pagina';
import { EstadoError } from '@/components/ui/estados';
import { useAuth } from '@/hooks/useAuth';
import { crearProducto } from '@/services/productos.service';

export default function NuevoProductoPage() {
  const { usuario } = useAuth();
  const router = useRouter();

  async function guardar(datos) {
    const producto = await crearProducto(datos);
    toast.success('Producto creado');
    router.replace(`/productos/${producto.id}`);
  }

  return (
    <>
      <EncabezadoPagina titulo="Nuevo producto" descripcion="El producto se crea con stock inicial de cero.">
        <Button asChild variant="outline"><Link href="/productos">Volver a productos</Link></Button>
      </EncabezadoPagina>
      {usuario.rol === 'vendedor'
        ? <EstadoError titulo="No tienes permiso para crear productos" />
        : <FormularioProducto editarPrecios onGuardar={guardar} onCancelar={() => router.push('/productos')} />}
    </>
  );
}
