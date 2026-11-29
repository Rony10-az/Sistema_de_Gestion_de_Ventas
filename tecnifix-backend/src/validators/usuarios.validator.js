// Validación de los datos de usuarios. Responde 400 con el formato acordado:
// { error: 'Datos inválidos', campos: { campo: 'mensaje' } }.

const { z } = require('zod');

const ROLES = ['admin', 'vendedor', 'almacenero'];

const nombre = z
  .string({ error: 'El nombre es obligatorio' })
  .trim()
  .min(3, 'El nombre debe tener al menos 3 caracteres')
  .max(120, 'El nombre no puede pasar de 120 caracteres');

// bcrypt solo usa los primeros 72 bytes: una clave más larga se rechaza.
const password = z
  .string({ error: 'La contraseña es obligatoria' })
  .min(8, 'La contraseña debe tener al menos 8 caracteres')
  .refine((valor) => Buffer.byteLength(valor) <= 72, {
    error: 'La contraseña es demasiado larga',
  });

const rol = z.enum(ROLES, { error: 'El rol debe ser admin, vendedor o almacenero' });

const usuarioNuevo = z.object({
  nombre,
  email: z
    .string({ error: 'El correo es obligatorio' })
    .trim()
    .toLowerCase()
    .max(150, 'El correo no puede pasar de 150 caracteres')
    .pipe(z.email('El correo no tiene un formato válido')),
  password,
  rol,
});

// El correo no se edita. La contraseña y el estado solo cambian si se envían.
const usuarioEditado = z.object({
  nombre,
  rol,
  activo: z.boolean({ error: 'El estado debe ser verdadero o falso' }).optional(),
  password: password.optional(),
});

// El id es un SERIAL de PostgreSQL: entero positivo de 32 bits.
const parametros = z.object({
  id: z.coerce.number().int().positive().max(2147483647, 'El id no es válido'),
});

// Un valor de consulta ausente o mal escrito toma el valor por defecto.
const consulta = z.object({
  pagina: z.coerce.number().int().min(1).max(100000).catch(1),
  limite: z.coerce.number().int().min(1).max(100).catch(10),
  buscar: z.string().trim().max(60).catch(''),
});

// Valida req[origen] y deja el resultado ya limpio en res.locals[origen].
function validarCon(esquema, origen) {
  return (req, res, next) => {
    const resultado = esquema.safeParse(req[origen] ?? {});
    if (!resultado.success) {
      const campos = {};
      for (const { path, message } of resultado.error.issues) {
        const campo = path[0] ?? origen;
        campos[campo] ??= message;
      }
      return res.status(400).json({ error: 'Datos inválidos', campos });
    }
    res.locals[origen] = resultado.data;
    return next();
  };
}

module.exports = {
  validarUsuarioNuevo: validarCon(usuarioNuevo, 'body'),
  validarUsuarioEditado: validarCon(usuarioEditado, 'body'),
  validarId: validarCon(parametros, 'params'),
  validarConsulta: validarCon(consulta, 'query'),
};
