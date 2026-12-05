// Validación de las reservas. Responde 400 con el formato acordado:
// { error: 'Datos inválidos', campos: { 'items.0.cantidad': 'mensaje' } }.

const { z } = require('zod');

const ENTERO_MAXIMO = 2147483647; // INTEGER de PostgreSQL

const idDe = (mensaje) =>
  z.number({ error: mensaje }).int(mensaje).positive(mensaje).max(ENTERO_MAXIMO, mensaje);

const linea = z.object(
  {
    producto_id: idDe('Elige un producto'),
    cantidad: z
      .number({ error: 'La cantidad es obligatoria' })
      .int('La cantidad debe ser un número entero')
      .positive('La cantidad debe ser mayor que 0')
      .max(100, 'Se pueden reservar hasta 100 unidades por producto'),
  },
  { error: 'La línea no es válida' }
);

const reserva = z.object({
  nombre: z
    .string({ error: 'El nombre es obligatorio' })
    .trim()
    .min(3, 'El nombre debe tener al menos 3 caracteres')
    .max(150, 'El nombre no puede pasar de 150 caracteres'),
  documento: z
    .string({ error: 'El documento es obligatorio' })
    .trim()
    .regex(/^(\d{8}|\d{11})$/, 'Escribe un DNI de 8 dígitos o un RUC de 11'),
  telefono: z
    .string({ error: 'El teléfono es obligatorio' })
    .trim()
    .regex(/^9\d{8}$/, 'El teléfono debe tener 9 dígitos y empezar con 9'),
  items: z
    .array(linea, { error: 'Agrega al menos un producto' })
    .min(1, 'Agrega al menos un producto')
    .max(20, 'Una reserva admite hasta 20 productos')
    .refine((items) => new Set(items.map((item) => item.producto_id)).size === items.length, {
      error: 'No repitas un producto: suma las cantidades en una sola línea',
    }),
});

// Un valor de consulta ausente o mal escrito toma el valor por defecto.
const consulta = z.object({
  pagina: z.coerce.number().int().min(1).max(100000).catch(1),
  limite: z.coerce.number().int().min(1).max(100).catch(10),
  buscar: z.string().trim().max(60).catch(''),
});

const parametros = z.object({
  id: z.coerce.number().int().positive().max(ENTERO_MAXIMO),
});

// Solo se puede cerrar una reserva: atenderla o cancelarla.
const cambioEstado = z.object({
  estado: z.enum(['atendida', 'cancelada'], { error: 'El estado debe ser atendida o cancelada' }),
});

function validarId(req, res, next) {
  const resultado = parametros.safeParse(req.params);
  if (!resultado.success) {
    return res.status(400).json({ error: 'Datos inválidos', campos: { id: 'El id no es válido' } });
  }
  res.locals.params = resultado.data;
  return next();
}

function validarCambioEstado(req, res, next) {
  const resultado = cambioEstado.safeParse(req.body ?? {});
  if (!resultado.success) {
    const campos = {};
    for (const { path, message } of resultado.error.issues) {
      campos[path.join('.') || 'body'] ??= message;
    }
    return res.status(400).json({ error: 'Datos inválidos', campos });
  }
  res.locals.body = resultado.data;
  return next();
}

function validarReserva(req, res, next) {
  const resultado = reserva.safeParse(req.body ?? {});
  if (!resultado.success) {
    const campos = {};
    for (const { path, message } of resultado.error.issues) {
      campos[path.join('.') || 'body'] ??= message;
    }
    return res.status(400).json({ error: 'Datos inválidos', campos });
  }
  res.locals.body = resultado.data;
  return next();
}

function validarConsulta(req, res, next) {
  res.locals.query = consulta.parse(req.query ?? {});
  next();
}

module.exports = { validarReserva, validarConsulta, validarId, validarCambioEstado };
