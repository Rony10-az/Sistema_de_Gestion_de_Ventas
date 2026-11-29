// Validación de los datos de pagos. Responde 400 con el formato acordado:
// { error: 'Datos inválidos', campos: { campo: 'mensaje' } }.
// El módulo de ventas reutiliza METODOS_PAGO y revisarReferencia para que ambas rutas
// pidan lo mismo.

const { z } = require('zod');

const METODOS_PAGO = ['efectivo', 'tarjeta', 'yape'];

const REFERENCIA = /^\d{13,19}$/;

// Con tarjeta la referencia es obligatoria: solo dígitos, de 13 a 19. Con los otros
// métodos se ignora (no se valida). Se usa dentro de un superRefine del objeto.
function revisarReferencia({ metodo_pago, referencia_pago }, ctx) {
  if (metodo_pago !== 'tarjeta') return;
  const vacia = referencia_pago === undefined || referencia_pago === null || referencia_pago === '';
  const mensaje = vacia
    ? 'La referencia es obligatoria con tarjeta'
    : typeof referencia_pago !== 'string' || !REFERENCIA.test(referencia_pago.trim())
      ? 'La referencia debe tener entre 13 y 19 dígitos'
      : null;
  if (mensaje) ctx.addIssue({ code: 'custom', path: ['referencia_pago'], message: mensaje });
}

// Deja la referencia limpia, y solo con tarjeta.
const limpiarReferencia = (datos) => ({
  metodo_pago: datos.metodo_pago,
  ...(datos.metodo_pago === 'tarjeta' && { referencia_pago: datos.referencia_pago.trim() }),
});

const simulacion = z
  .object({
    metodo_pago: z.enum(METODOS_PAGO, {
      error: 'El método de pago debe ser efectivo, tarjeta o yape',
    }),
    referencia_pago: z.unknown().optional(),
  })
  .superRefine(revisarReferencia)
  .transform(limpiarReferencia);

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
  METODOS_PAGO,
  revisarReferencia,
  limpiarReferencia,
  validarSimulacion: validarCon(simulacion, 'body'),
};
