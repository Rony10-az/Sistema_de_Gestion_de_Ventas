// Validación del catálogo público.

const { z } = require('zod');

const ENTERO_MAXIMO = 2147483647; // INTEGER de PostgreSQL

// Un valor de consulta ausente o mal escrito toma el valor por defecto.
const consulta = z.object({
  pagina: z.coerce.number().int().min(1).max(100000).catch(1),
  limite: z.coerce.number().int().min(1).max(100).catch(10),
  buscar: z.string().trim().max(60).catch(''),
  categoria: z.coerce.number().int().positive().max(ENTERO_MAXIMO).optional().catch(undefined),
});

const parametros = z.object({
  id: z.coerce.number().int().positive().max(ENTERO_MAXIMO),
});

function validarConsulta(req, res, next) {
  res.locals.query = consulta.parse(req.query ?? {});
  next();
}

function validarId(req, res, next) {
  const resultado = parametros.safeParse(req.params);
  if (!resultado.success) {
    return res.status(400).json({ error: 'Datos inválidos', campos: { id: 'El id no es válido' } });
  }
  res.locals.params = resultado.data;
  return next();
}

module.exports = { validarConsulta, validarId };
