// Validación de los datos de ventas. Responde 400 con el formato acordado:
// { error: 'Datos inválidos', campos: { 'items.0.cantidad': 'mensaje' } }.
// Los precios y los totales no figuran: el servidor los calcula con los datos de la base.

const { z } = require('zod');
const { METODOS_PAGO, revisarReferencia, limpiarReferencia } = require('./pagos.validator');

const idDe = (mensaje) =>
  z.number({ error: mensaje }).int(mensaje).positive(mensaje).max(2147483647, mensaje);

const linea = z.object(
  {
    producto_id: idDe('Elige un producto'),
    cantidad: z
      .number({ error: 'La cantidad es obligatoria' })
      .int('La cantidad debe ser un número entero')
      .positive('La cantidad debe ser mayor que 0')
      .max(1000000, 'La cantidad es demasiado alta'),
  },
  { error: 'La línea no es válida' }
);

// El cliente es opcional en una boleta: null o ausente cuentan como "sin cliente".
const clienteId = z.preprocess(
  (valor) => (valor === null ? undefined : valor),
  idDe('El cliente no es válido').optional()
);

const venta = z
  .object({
    cliente_id: clienteId,
    tipo_comprobante: z.enum(['boleta', 'factura'], {
      error: 'El comprobante debe ser boleta o factura',
    }),
    metodo_pago: z.enum(METODOS_PAGO, {
      error: 'El método de pago debe ser efectivo, tarjeta o yape',
    }),
    referencia_pago: z.unknown().optional(),
    items: z
      .array(linea, { error: 'Agrega al menos un producto' })
      .min(1, 'Agrega al menos un producto')
      .max(100, 'Una venta admite hasta 100 productos')
      .refine((items) => new Set(items.map((item) => item.producto_id)).size === items.length, {
        error: 'No repitas un producto: suma las cantidades en una sola línea',
      }),
  })
  .superRefine((datos, ctx) => {
    revisarReferencia(datos, ctx);
    // Que el cliente tenga RUC se comprueba en el service, que consulta la base.
    if (datos.tipo_comprobante === 'factura' && datos.cliente_id === undefined) {
      ctx.addIssue({
        code: 'custom',
        path: ['cliente_id'],
        message: 'La factura exige un cliente',
      });
    }
  })
  .transform((datos) => ({
    cliente_id: datos.cliente_id ?? null,
    tipo_comprobante: datos.tipo_comprobante,
    items: datos.items,
    ...limpiarReferencia(datos),
  }));

// El id es un SERIAL de PostgreSQL: entero positivo de 32 bits.
const parametros = z.object({
  id: z.coerce.number().int().positive().max(2147483647, 'El id no es válido'),
});

// Una fecha AAAA-MM-DD que existe en el calendario (rechaza, por ejemplo, 2026-02-31).
const fecha = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((texto) => {
    const dia = new Date(`${texto}T00:00:00Z`);
    return !Number.isNaN(dia.getTime()) && dia.toISOString().startsWith(texto);
  });

// Un valor de consulta ausente o mal escrito toma el valor por defecto: sin filtro ('').
const consulta = z.object({
  pagina: z.coerce.number().int().min(1).max(100000).catch(1),
  limite: z.coerce.number().int().min(1).max(100).catch(10),
  buscar: z.string().trim().max(60).catch(''),
  desde: fecha.catch(''),
  hasta: fecha.catch(''),
  estado: z.enum(['pagada', 'anulada']).catch(''),
});

// El motivo es opcional: sin cuerpo, vacío ('' o null) o ausente cuenta como "sin motivo".
const anulacion = z.object({
  motivo: z.preprocess(
    (valor) => (valor === '' || valor === null ? undefined : valor),
    z
      .string({ error: 'El motivo debe ser un texto' })
      .trim()
      .min(5, 'El motivo debe tener al menos 5 caracteres')
      .max(200, 'El motivo no puede pasar de 200 caracteres')
      .optional()
  ),
});

// Valida req[origen] y deja el resultado ya limpio en res.locals[origen].
function validarCon(esquema, origen) {
  return (req, res, next) => {
    const resultado = esquema.safeParse(req[origen] ?? {});
    if (!resultado.success) {
      const campos = {};
      for (const { path, message } of resultado.error.issues) {
        const campo = path.join('.') || origen;
        campos[campo] ??= message;
      }
      return res.status(400).json({ error: 'Datos inválidos', campos });
    }
    res.locals[origen] = resultado.data;
    return next();
  };
}

module.exports = {
  validarVenta: validarCon(venta, 'body'),
  validarId: validarCon(parametros, 'params'),
  validarConsulta: validarCon(consulta, 'query'),
  validarAnulacion: validarCon(anulacion, 'body'),
};
