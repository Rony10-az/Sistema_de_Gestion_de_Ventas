'use client';

// Página /usuarios (solo admin): lista de usuarios con su rol y estado, alta y edición en un diálogo,
// y desbloqueo de cuentas. No se borra a nadie: un usuario se desactiva desde "Editar".

import { useCallback, useEffect, useState } from 'react';
import { LockOpen, Pencil, Plus, UserCog } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Buscador } from '@/components/ui/buscador';
import { Button } from '@/components/ui/button';
import { EncabezadoInventario } from '@/components/inventario/EncabezadoInventario';
import { TablaInventario } from '@/components/inventario/TablaInventario';
import { EstadoError, EstadoVacio, TablaCargando } from '@/components/ui/estados';
import { BadgeEstadoUsuario, estaBloqueado } from '@/components/usuarios/BadgeEstadoUsuario';
import { FormularioUsuario } from '@/components/usuarios/FormularioUsuario';
import { useAuth } from '@/hooks/useAuth';
import { ROLES } from '@/lib/roles';
import { formatearFechaLima } from '@/services/fechas-lima';
import {
  actualizarUsuario, crearUsuario, desbloquearUsuario, listarUsuarios,
} from '@/services/usuarios.service';

const LIMITE = 10;

export default function UsuariosPage() {
  const { usuario: sesion } = useAuth();
  const [buscar, setBuscar] = useState('');
  const [pagina, setPagina] = useState(1);
  const [resultado, setResultado] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [formulario, setFormulario] = useState({ abierto: false, usuario: null });
  const [desbloqueando, setDesbloqueando] = useState(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      setResultado(await listarUsuarios({ buscar, pagina, limite: LIMITE }));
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
    const editando = formulario.usuario;
    if (editando) await actualizarUsuario(editando.id, datos);
    else await crearUsuario(datos);
    toast.success(editando ? 'Usuario actualizado' : 'Usuario creado');
    await cargar();
  }

  async function desbloquear(usuario) {
    setDesbloqueando(usuario.id);
    try {
      await desbloquearUsuario(usuario.id);
      toast.success(`La cuenta de ${usuario.nombre} quedó desbloqueada`);
      await cargar();
    } catch (e) {
      toast.error(e.message || 'No se pudo desbloquear la cuenta');
    } finally {
      setDesbloqueando(null);
    }
  }

  const abrirNuevo = () => setFormulario({ abierto: true, usuario: null });


  const columnas = [
    { titulo: 'Nombre', principal: true, mostrar: (u) => (
      <span className="font-semibold">{u.nombre}{u.id === sesion?.id && <Badge variant="outline" className="ml-2">Tú</Badge>}</span>
    ) },
    { titulo: 'Correo', anchoMovil: true, mostrar: (u) => <span className="break-all text-muted-foreground">{u.email}</span> },
    { titulo: 'Rol', mostrar: (u) => ROLES[u.rol] ?? u.rol },
    { titulo: 'Estado', mostrar: (u) => (
      <>
        <BadgeEstadoUsuario usuario={u} />
        {u.intentos_fallidos > 0 && <p className="mt-1 text-xs text-muted-foreground">
          {u.intentos_fallidos} {u.intentos_fallidos === 1 ? 'intento fallido' : 'intentos fallidos'}
        </p>}
      </>
    ) },
    { titulo: 'Alta', mostrar: (u) => formatearFechaLima(u.creado_en) },
    { titulo: 'Acciones', anchoMovil: true, clase: 'md:text-right', mostrar: (u) => (
      <div className="flex flex-wrap gap-1 md:justify-end">
        {(estaBloqueado(u) || u.intentos_fallidos > 0) && (
          <Button variant="outline" size="sm" className="min-h-10 rounded-md"
            onClick={() => desbloquear(u)} disabled={desbloqueando !== null}
            aria-label={'Desbloquear la cuenta de ' + u.nombre}>
            <LockOpen aria-hidden="true" /> {desbloqueando === u.id ? 'Desbloqueando…' : 'Desbloquear'}
          </Button>
        )}
        <Button variant="ghost" size="sm" className="min-h-10 rounded-md"
          onClick={() => setFormulario({ abierto: true, usuario: u })} aria-label={'Editar a ' + u.nombre}>
          <Pencil aria-hidden="true" /> Editar
        </Button>
      </div>
    ) },
  ];

  return (
    <>
      <EncabezadoInventario icono={UserCog} titulo="Usuarios" descripcion="Crea cuentas para el personal y asígnales un rol.">
        <Button onClick={abrirNuevo}>
          <Plus aria-hidden="true" />
          Nuevo usuario
        </Button>
      </EncabezadoInventario>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4">
        <Buscador onBuscar={alBuscar} placeholder="Buscar por nombre o correo…" />
        {!cargando && !error && resultado && <span role="status" className="text-sm text-muted-foreground">{resultado.total} cuentas</span>}
      </div>

      {cargando && <TablaCargando columnas={5} />}

      {!cargando && error && <EstadoError mensaje={error.message} onReintentar={cargar} />}

      {!cargando && !error && resultado?.data.length === 0 && (
        <EstadoVacio
          titulo={buscar ? 'Sin resultados' : 'Aún no hay usuarios'}
          descripcion={buscar ? `No encontramos usuarios para “${buscar}”.` : 'Crea la primera cuenta para empezar.'}
          accion={
            !buscar && (
              <Button onClick={abrirNuevo}>
                <Plus aria-hidden="true" />
                Nuevo usuario
              </Button>
            )
          }
        />
      )}

      {!cargando && !error && resultado?.data.length > 0 && (
        <TablaInventario columnas={columnas} consulta={{ datos: resultado }} onCambiarPagina={setPagina} />
      )}

      <FormularioUsuario
        open={formulario.abierto}
        onOpenChange={(abierto) => setFormulario((f) => ({ ...f, abierto }))}
        usuario={formulario.usuario}
        esPropio={Boolean(formulario.usuario) && formulario.usuario.id === sesion?.id}
        onGuardar={guardar}
      />
    </>
  );
}
