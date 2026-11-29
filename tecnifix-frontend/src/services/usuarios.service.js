// Llamadas al dominio /usuarios del backend (o a los datos de prueba si USAR_MOCKS). Solo admin.
// Rutas: GET/POST /usuarios · PUT /usuarios/:id · PATCH /usuarios/:id/desbloquear
// No hay DELETE: un usuario se desactiva con PUT { activo: false }.

import { apiFetch, ApiError } from '../lib/fetcher';
import { USAR_MOCKS, simular, paginar } from '../lib/mock';
import { usuarioMock } from '../mocks/reportes.mock';
import { usuariosMock } from '../mocks/usuarios.mock';

export const ROLES_USUARIO = ['admin', 'vendedor', 'almacenero'];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Ejecuta una operación del mock como admin. La operación devuelve los datos o lanza un ApiError.
function conMock(operacion) {
  try {
    return simular(operacion(usuarioMock(['admin'])));
  } catch (error) {
    return Promise.reject(error);
  }
}

// Las mismas reglas del backend (validators/usuarios.validator.js). Devuelve { campo: mensaje }.
function validar({ nombre, email, password, rol }, { conEmail, passwordObligatoria }) {
  const campos = {};
  const texto = String(nombre ?? '').trim();
  if (texto.length < 3) campos.nombre = 'El nombre debe tener al menos 3 caracteres';
  else if (texto.length > 120) campos.nombre = 'El nombre no puede pasar de 120 caracteres';
  if (conEmail) {
    const correo = String(email ?? '').trim();
    if (!correo) campos.email = 'El correo es obligatorio';
    else if (correo.length > 150) campos.email = 'El correo no puede pasar de 150 caracteres';
    else if (!EMAIL.test(correo)) campos.email = 'El correo no tiene un formato válido';
  }
  if (!ROLES_USUARIO.includes(rol)) campos.rol = 'El rol debe ser admin, vendedor o almacenero';
  if (password || passwordObligatoria) {
    if (!password) campos.password = 'La contraseña es obligatoria';
    else if (password.length < 8) campos.password = 'La contraseña debe tener al menos 8 caracteres';
    else if (new TextEncoder().encode(password).length > 72) campos.password = 'La contraseña es demasiado larga';
  }
  return campos;
}

function exigirValidos(campos) {
  if (Object.keys(campos).length) throw new ApiError(400, 'Datos inválidos', campos);
}

function buscarUsuario(id) {
  const usuario = usuariosMock.find((u) => u.id === Number(id));
  if (!usuario) throw new ApiError(404, 'Usuario no encontrado');
  return usuario;
}

export function listarUsuarios({ buscar = '', pagina = 1, limite = 10 } = {}) {
  if (USAR_MOCKS) {
    return conMock(() => paginar(usuariosMock, { buscar, pagina, limite, camposBusqueda: ['nombre', 'email'] }));
  }
  const params = new URLSearchParams({ pagina, limite });
  if (buscar.trim() && buscar.trim().length <= 60) params.set('buscar', buscar.trim());
  return apiFetch(`/usuarios?${params}`);
}

// datos: { nombre, email, password, rol }. Responde 201 con el usuario (sin contraseña).
export function crearUsuario({ nombre, email, password, rol }) {
  const cuerpo = { nombre: String(nombre).trim(), email: String(email).trim().toLowerCase(), password, rol };
  if (USAR_MOCKS) {
    return conMock(() => {
      exigirValidos(validar(cuerpo, { conEmail: true, passwordObligatoria: true }));
      if (usuariosMock.some((u) => u.email.toLowerCase() === cuerpo.email)) {
        throw new ApiError(409, 'Ya existe un usuario con ese correo');
      }
      const nuevo = {
        id: Math.max(0, ...usuariosMock.map((u) => u.id)) + 1,
        nombre: cuerpo.nombre,
        email: cuerpo.email,
        rol: cuerpo.rol,
        activo: true,
        intentos_fallidos: 0,
        bloqueado_hasta: null,
        creado_en: new Date().toISOString(),
      };
      usuariosMock.push(nuevo);
      return nuevo;
    });
  }
  return apiFetch('/usuarios', { method: 'POST', body: cuerpo });
}

// datos: { nombre, rol, activo?, password? }. El correo no se edita. `activo` y `password` solo se
// envían si vienen: lo que no se envía conserva su valor.
export function actualizarUsuario(id, { nombre, rol, activo, password }) {
  const cuerpo = {
    nombre: String(nombre).trim(),
    rol,
    ...(activo === undefined ? {} : { activo }),
    ...(password ? { password } : {}),
  };
  if (USAR_MOCKS) {
    return conMock((solicitante) => {
      const actual = buscarUsuario(id);
      exigirValidos(validar(cuerpo, { conEmail: false, passwordObligatoria: false }));
      if (actual.id === solicitante.id && (cuerpo.activo === false || cuerpo.rol !== actual.rol)) {
        throw new ApiError(403, 'No puedes desactivarte ni cambiar tu propio rol');
      }
      actual.nombre = cuerpo.nombre;
      actual.rol = cuerpo.rol;
      if (cuerpo.activo !== undefined) actual.activo = cuerpo.activo;
      return actual;
    });
  }
  return apiFetch(`/usuarios/${id}`, { method: 'PUT', body: cuerpo });
}

// Pone los intentos fallidos en 0 y quita el bloqueo. Responde el usuario.
export function desbloquearUsuario(id) {
  if (USAR_MOCKS) {
    return conMock(() => {
      const usuario = buscarUsuario(id);
      usuario.intentos_fallidos = 0;
      usuario.bloqueado_hasta = null;
      return usuario;
    });
  }
  return apiFetch(`/usuarios/${id}/desbloquear`, { method: 'PATCH' });
}
