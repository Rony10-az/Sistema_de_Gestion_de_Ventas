'use client';

// Diálogo para crear (usuario=null) o editar un usuario. No llama a la API: recibe
//   onGuardar(datos) → promesa; puede lanzar ApiError con `campos` (400) o un 409 por correo repetido.
// Crear: nombre, correo, rol y contraseña temporal. Editar: nombre, rol, estado y nueva contraseña
// (opcional); el correo se muestra pero no se puede cambiar. Con esPropio, el rol y el estado quedan
// fijos (un admin no puede desactivarse ni cambiar su propio rol). Se cierra solo si onGuardar termina bien.

import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { CampoFormulario } from '@/components/ui/campo-formulario';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ROLES } from '@/lib/roles';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validar(valores, editando) {
  const errores = {};
  const nombre = valores.nombre.trim();
  if (nombre.length < 3) errores.nombre = 'El nombre debe tener al menos 3 caracteres';
  else if (nombre.length > 120) errores.nombre = 'El nombre no puede pasar de 120 caracteres';
  if (!editando) {
    const correo = valores.email.trim();
    if (!correo) errores.email = 'El correo es obligatorio';
    else if (!EMAIL.test(correo)) errores.email = 'El correo no tiene un formato válido';
  }
  if (!valores.rol) errores.rol = 'Elige un rol';
  if (!editando || valores.password) {
    if (!valores.password) errores.password = 'La contraseña es obligatoria';
    else if (valores.password.length < 8) errores.password = 'La contraseña debe tener al menos 8 caracteres';
  }
  return errores;
}

function Campos({ usuario, esPropio, onGuardar, onCerrar }) {
  const editando = Boolean(usuario);
  const [valores, setValores] = useState({
    nombre: usuario?.nombre ?? '',
    email: usuario?.email ?? '',
    rol: usuario?.rol ?? '',
    activo: usuario ? usuario.activo : true,
    password: '',
  });
  const [errores, setErrores] = useState({});
  const [verClave, setVerClave] = useState(false);
  const [guardando, setGuardando] = useState(false);

  function cambiar(campo, valor) {
    setValores((v) => ({ ...v, [campo]: valor }));
    setErrores((e) => ({ ...e, [campo]: undefined }));
  }

  async function enviar(evento) {
    evento.preventDefault();
    const encontrados = validar(valores, editando);
    if (Object.keys(encontrados).length > 0) {
      setErrores(encontrados);
      return;
    }

    setGuardando(true);
    try {
      await onGuardar(
        editando
          ? {
              nombre: valores.nombre,
              rol: valores.rol,
              // Con la cuenta propia no se envía `activo`: no cambia y el backend lo rechazaría.
              ...(esPropio ? {} : { activo: valores.activo }),
              ...(valores.password ? { password: valores.password } : {}),
            }
          : { nombre: valores.nombre, email: valores.email, rol: valores.rol, password: valores.password },
      );
      onCerrar();
    } catch (error) {
      if (error.campos) setErrores(error.campos);
      else if (error.status === 409) setErrores({ email: error.message });
      else toast.error(error.message || 'No se pudo guardar el usuario');
    } finally {
      setGuardando(false);
    }
  }

  const desactivando = editando && usuario.activo && !valores.activo;

  return (
    <form onSubmit={enviar} noValidate className="flex flex-col gap-4">
      <CampoFormulario id="usuario-nombre" etiqueta="Nombre" error={errores.nombre}>
        <Input
          id="usuario-nombre"
          value={valores.nombre}
          onChange={(e) => cambiar('nombre', e.target.value)}
          aria-invalid={!!errores.nombre}
          aria-describedby={errores.nombre ? 'usuario-nombre-error' : undefined}
        />
      </CampoFormulario>

      <CampoFormulario
        id="usuario-email"
        etiqueta="Correo"
        error={errores.email}
        ayuda={editando ? 'El correo no se puede cambiar.' : undefined}
      >
        <Input
          id="usuario-email"
          type="email"
          value={valores.email}
          onChange={(e) => cambiar('email', e.target.value)}
          disabled={editando}
          autoComplete="off"
          aria-invalid={!!errores.email}
          aria-describedby={errores.email ? 'usuario-email-error' : undefined}
        />
      </CampoFormulario>

      <div className="grid gap-4 sm:grid-cols-2">
        <CampoFormulario
          id="usuario-rol"
          etiqueta="Rol"
          error={errores.rol}
          ayuda={esPropio ? 'No puedes cambiar tu propio rol.' : undefined}
        >
          <Select value={valores.rol} onValueChange={(rol) => cambiar('rol', rol)} disabled={esPropio}>
            <SelectTrigger id="usuario-rol" aria-invalid={!!errores.rol}>
              <SelectValue placeholder="Elige un rol" />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(ROLES).map(([valor, texto]) => (
                <SelectItem key={valor} value={valor}>
                  {texto}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CampoFormulario>

        {editando && (
          <CampoFormulario
            id="usuario-estado"
            etiqueta="Estado"
            ayuda={esPropio ? 'No puedes desactivar tu propia cuenta.' : undefined}
          >
            <Select
              value={valores.activo ? 'activo' : 'inactivo'}
              onValueChange={(estado) => cambiar('activo', estado === 'activo')}
              disabled={esPropio}
            >
              <SelectTrigger id="usuario-estado">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="activo">Activa</SelectItem>
                <SelectItem value="inactivo">Inactiva</SelectItem>
              </SelectContent>
            </Select>
          </CampoFormulario>
        )}
      </div>

      {desactivando && (
        <p role="status" className="rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 text-sm text-amber-100">
          Al desactivar la cuenta, {usuario.nombre} no podrá iniciar sesión y sus sesiones abiertas dejarán de valer.
          Podrás reactivarla cuando quieras.
        </p>
      )}

      <CampoFormulario
        id="usuario-password"
        etiqueta={editando ? 'Nueva contraseña (opcional)' : 'Contraseña temporal'}
        error={errores.password}
        ayuda={editando ? 'Déjala vacía para conservar la actual. Mínimo 8 caracteres.' : 'Mínimo 8 caracteres.'}
      >
        <div className="relative">
          <Input
            id="usuario-password"
            type={verClave ? 'text' : 'password'}
            value={valores.password}
            onChange={(e) => cambiar('password', e.target.value)}
            autoComplete="new-password"
            className="pr-11"
            aria-invalid={!!errores.password}
            aria-describedby={errores.password ? 'usuario-password-error' : undefined}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="absolute right-1 top-1/2 size-8 -translate-y-1/2"
            onClick={() => setVerClave((v) => !v)}
            aria-label={verClave ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            aria-pressed={verClave}
          >
            {verClave ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
          </Button>
        </div>
      </CampoFormulario>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCerrar} disabled={guardando}>
          Cancelar
        </Button>
        <Button type="submit" disabled={guardando}>
          {guardando ? 'Guardando…' : 'Guardar'}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function FormularioUsuario({ open, onOpenChange, usuario = null, esPropio = false, onGuardar }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{usuario ? 'Editar usuario' : 'Nuevo usuario'}</DialogTitle>
          <DialogDescription>
            {usuario ? 'Cambia el nombre, el rol o el estado de la cuenta.' : 'Crea una cuenta para el personal y asígnale un rol.'}
          </DialogDescription>
        </DialogHeader>
        <Campos usuario={usuario} esPropio={esPropio} onGuardar={onGuardar} onCerrar={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}
