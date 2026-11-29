// Validación de los parámetros de los reportes. Un valor ausente o mal escrito toma el
// valor por defecto, como en los demás listados. Que el rango tenga sentido (desde no
// posterior a hasta, máximo 366 días) lo comprueba reportes.service, que resuelve los
// valores por defecto.

const { z } = require('zod');

// Una fecha AAAA-MM-DD que existe en el calendario (rechaza, por ejemplo, 2026-02-31).
const fecha = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((texto) => {
    const dia = new Date(`${texto}T00:00:00Z`);
    return !Number.isNaN(dia.getTime()) && dia.toISOString().startsWith(texto);
  });

// '' significa "sin fecha": el service completa el rango.
const consulta = z.object({
  desde: fecha.catch(''),
  hasta: fecha.catch(''),
  limite: z.coerce.number().int().min(1).max(100).catch(5),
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
  validarConsulta: validarCon(consulta, 'query'),
};
