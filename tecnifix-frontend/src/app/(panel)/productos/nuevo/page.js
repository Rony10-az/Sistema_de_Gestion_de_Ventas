'use client';

import { useRouter } from 'next/navigation';
import { PackagePlus } from 'lucide-react';
import { toast } from 'sonner';
import { EstadoPagina } from '@/components/errores/EstadoPagina';
import { EncabezadoInventario } from '@/components/inventario/EncabezadoInventario';
import { FormularioProducto } from '@/components/inventario/FormularioProducto';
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

  const volver = { href: '/productos', texto: 'Volver a productos' };
  if (usuario.rol === 'vendedor') {
    return <EstadoPagina codigo={403} integrada acciones={[volver]} detalle="Tu rol puede consultar los productos del catálogo." />;
  }

  return (
    <>
      <EncabezadoInventario titulo="Nuevo producto" icono={PackagePlus} volver={volver}
        descripcion="Registra el repuesto, su categoría y el mínimo para alertas de stock." />
      <FormularioProducto editarPrecios onGuardar={guardar} onCancelar={() => router.push('/productos')} />
    </>
  );
}
