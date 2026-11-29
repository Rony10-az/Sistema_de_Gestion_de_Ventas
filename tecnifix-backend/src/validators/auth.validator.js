// Validación del inicio de sesión. No revisa el formato ni el largo mínimo de la
// contraseña: eso solo se exige al crear usuarios.

const { z } = require('zod');

const login = z.object({
  email: z.string({ error: 'Escribe tu correo' }).trim().min(1, 'Escribe tu correo').max(150),
  password: z
    .string({ error: 'Escribe tu contraseña' })
    .min(1, 'Escribe tu contraseña')
    .max(200),
});

function validarLogin(req, res, next) {
  const resultado = login.safeParse(req.body ?? {});
  if (!resultado.success) {
    const campos = {};
    for (const { path, message } of resultado.error.issues) {
      campos[path[0] ?? 'body'] ??= message;
    }
    return res.status(400).json({ error: 'Datos inválidos', campos });
  }
  res.locals.body = resultado.data;
  return next();
}

module.exports = { validarLogin };
