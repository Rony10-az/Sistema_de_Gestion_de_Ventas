'use client';

// Página /clientes: listado paginado con buscador por documento o nombre,
// y alta/edición en un diálogo. Visible para admin y vendedor (ver lib/roles.js).

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Pencil, Plus, Trash2, Users } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Buscador } from '@/components/ui/buscador';
import { Button } from '@/components/ui/button';
import { ConfirmarDialogo } from '@/components/ui/confirmar-dialogo';
import { EncabezadoInventario } from '@/components/inventario/EncabezadoInventario';
import { TablaInventario } from '@/components/inventario/TablaInventario';
import { EstadoError, EstadoVacio, TablaCargando } from '@/components/ui/estados';
import { FormularioCliente } from '@/components/clientes/FormularioCliente';
import { useAuth } from '@/hooks/useAuth';
import {
  actualizarCliente, crearCliente, eliminarCliente, existeDocumento, listarClientes,
} from '@/services/clientes.service';

const LIMITE = 10;

export default function ClientesPage() {
  const { usuario } = useAuth();
  const esAdmin = usuario?.rol === 'admin';
  const [buscar, setBuscar] = useState('');
  const [pagina, setPagina] = useState(1);
  const [resultado, setResultado] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [formulario, setFormulario] = useState({ abierto: false, cliente: null });
  const eliminacion = useRef(false);
  const [eliminando, setEliminando] = useState(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      setResultado(await listarClientes({ buscar, pagina, limite: LIMITE }));
    } catch (e) {
      setError(e);
    } finally {
      setCargando(false);
    }
  }, [buscar, pagina]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const alBuscar = useCallback((texto) => {
    setBuscar(texto);
    setPagina(1);
  }, []);

  async function guardar(datos) {
    const editando = formulario.cliente;
    if (editando) await actualizarCliente(editando.id, datos);
    else await crearCliente(datos);
    toast.success(editando ? 'Cliente actualizado' : 'Cliente creado');
    await cargar();
  }

  // Solo admin. Si el cliente tiene ventas, la API responde 409 y se muestra su mensaje.
  async function eliminar(cliente) {
    if (eliminacion.current) return;
    eliminacion.current = true;
    setEliminando(cliente.id);
    try {
      await eliminarCliente(cliente.id);
      toast.success('Cliente eliminado');
      if (resultado.data.length === 1 && pagina > 1) setPagina(pagina - 1);
      else await cargar();
    } catch (e) {
      toast.error(e.message || 'No se pudo eliminar el cliente');
    } finally {
      eliminacion.current = false;
      setEliminando(null);
    }
  }

  const abrirNuevo = () => setFormulario({ abierto: true, cliente: null });


  const columnas = [
    { titulo: 'Nombre', principal: true, mostrar: (c) => (
      <Link href={'/clientes/' + c.id} className="font-semibold hover:text-accent-foreground hover:underline">{c.nombre}</Link>
    ) },
    { titulo: 'Documento', mostrar: (c) => <span className="tabular-nums"><Badge variant="outline" className="mr-1">{c.tipo_documento}</Badge> {c.documento}</span> },
    { titulo: 'Teléfono', mostrar: (c) => c.telefono || '—' },
    { titulo: 'Correo', anchoMovil: true, mostrar: (c) => <span className="break-all text-muted-foreground">{c.email || '—'}</span> },
    { titulo: 'Acciones', clase: 'md:text-right', anchoMovil: true, mostrar: (c) => (
      <div className="flex flex-wrap gap-1 md:justify-end">
        <Button variant="ghost" size="sm" className="min-h-10 rounded-md" onClick={() => setFormulario({ abierto: true, cliente: c })}
          aria-label={'Editar a ' + c.nombre}><Pencil aria-hidden="true" /> Editar</Button>
        {esAdmin && (
          <ConfirmarDialogo titulo={'¿Eliminar a ' + c.nombre + '?'}
            descripcion="Esta acción es definitiva. Los clientes con ventas registradas se conservan."
            textoConfirmar="Eliminar cliente" peligro onConfirmar={() => eliminar(c)}>
            <Button variant="ghost" size="sm" className="min-h-10 rounded-md" aria-label={'Eliminar a ' + c.nombre} disabled={eliminando !== null}>
              <Trash2 aria-hidden="true" /> {eliminando === c.id ? 'Eliminando…' : 'Eliminar'}
            </Button>
          </ConfirmarDialogo>
        )}
      </div>
    ) },
  ];

  return (
    <>
      <EncabezadoInventario icono={Users} titulo="Clientes" descripcion="Registro de clientes con DNI o RUC y su historial de compras.">
        <Button onClick={abrirNuevo}>
          <Plus aria-hidden="true" />
          Nuevo cliente
        </Button>
      </EncabezadoInventario>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4">
        <Buscador onBuscar={alBuscar} placeholder="Buscar por documento o nombre…" />
        {!cargando && !error && resultado && <span role="status" className="text-sm text-muted-foreground">{resultado.total} clientes</span>}
      </div>

      {cargando && <TablaCargando columnas={5} />}

      {!cargando && error && <EstadoError mensaje={error.message} onReintentar={cargar} />}

      {!cargando && !error && resultado?.data.length === 0 && (
        <EstadoVacio
          titulo={buscar ? 'Sin resultados' : 'Aún no hay clientes'}
          descripcion={buscar ? `No encontramos clientes para “${buscar}”.` : 'Registra tu primer cliente para empezar.'}
          accion={
            !buscar && (
              <Button onClick={abrirNuevo}>
                <Plus aria-hidden="true" />
                Nuevo cliente
              </Button>
            )
          }
        />
      )}

      {!cargando && !error && resultado?.data.length > 0 && (
        <TablaInventario columnas={columnas} consulta={{ datos: resultado }} onCambiarPagina={setPagina} />
      )}

      <FormularioCliente
        open={formulario.abierto}
        onOpenChange={(abierto) => setFormulario((f) => ({ ...f, abierto }))}
        cliente={formulario.cliente}
        onGuardar={guardar}
        verificarDocumento={existeDocumento}
      />
    </>
  );
}
