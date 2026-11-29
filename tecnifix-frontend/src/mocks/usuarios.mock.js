// Datos de prueba del módulo Usuarios (NEXT_PUBLIC_USE_MOCKS=true).
// Misma forma que GET /usuarios de docs/API.md (la contraseña nunca se guarda ni se devuelve).
// Parte de los 3 usuarios del login de prueba y suma dos más para poder ver los estados:
// una cuenta inactiva y una bloqueada por intentos fallidos.
//
// Ojo: el login de prueba (auth.mock.js) solo conoce a sus 3 usuarios fijos. Una cuenta creada
// aquí aparece en la lista, pero no puede iniciar sesión con datos de prueba.

import { usuariosDePrueba } from './auth.mock';

const ALTA = '2026-10-01T15:00:00.000Z';

const deLogin = usuariosDePrueba.map((u) => ({
  id: u.id,
  nombre: u.nombre,
  email: u.email,
  rol: u.rol,
  activo: true,
  intentos_fallidos: 0,
  bloqueado_hasta: null,
  creado_en: ALTA,
}));

export const usuariosMock = [
  ...deLogin,
  {
    id: 4,
    nombre: 'Marco Díaz',
    email: 'marco.diaz@tecnifix.pe',
    rol: 'vendedor',
    activo: false,
    intentos_fallidos: 0,
    bloqueado_hasta: null,
    creado_en: '2026-10-15T14:30:00.000Z',
  },
  {
    id: 5,
    nombre: 'Elena Torres',
    email: 'elena.torres@tecnifix.pe',
    rol: 'almacenero',
    activo: true,
    intentos_fallidos: 5,
    // Bloqueada 15 minutos desde que se carga la app, como haría el backend tras 5 intentos fallidos.
    bloqueado_hasta: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
    creado_en: '2026-11-03T16:10:00.000Z',
  },
];
