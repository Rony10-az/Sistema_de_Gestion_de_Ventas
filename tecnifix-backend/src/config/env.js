// Carga y centraliza las variables de entorno (.env) en un solo objeto.
// Cualquier otro archivo que necesite una variable de entorno la pide aquí,
// nunca lee process.env directamente fuera de este archivo.

require('dotenv').config();

const env = {
  port: process.env.PORT || 4000,
  nodeEnv: process.env.NODE_ENV || 'development',
  // Uno o varios orígenes separados por coma.
  corsOrigin: (process.env.CORS_ORIGIN || 'http://localhost:3000')
    .split(',')
    .map((origen) => origen.trim()),
  // Proxies delante de la API (1 en Render). Con 0 no se confía en X-Forwarded-For.
  proxies: Number(process.env.TRUST_PROXY) || 0,
  // Datos de prueba: se cargan en desarrollo; en producción solo con SEED_DEMO=true.
  datosDemo: process.env.SEED_DEMO
    ? process.env.SEED_DEMO === 'true'
    : process.env.NODE_ENV !== 'production',
  db: {
    // Si hay DATABASE_URL (base en la nube), tiene prioridad sobre DB_*.
    url: process.env.DATABASE_URL,
    // Cifrado. Con DB_SSL_CA además se verifica el certificado del servidor.
    ssl: process.env.DB_SSL === 'true',
    sslCa: process.env.DB_SSL_CA,
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
  },
  // Intentos fallidos de login por IP cada 15 minutos.
  limiteLogin: Number(process.env.LIMITE_LOGIN) || (process.env.NODE_ENV === 'test' ? 1000 : 20),
  // Reservas de la tienda por IP cada 15 minutos.
  limiteReservas:
    Number(process.env.LIMITE_RESERVAS) || (process.env.NODE_ENV === 'test' ? 1000 : 10),
  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  },
  // Opcional: sin estos datos la API funciona, pero no envía correos.
  correo: {
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    user: process.env.SMTP_USER,
    password: process.env.SMTP_PASSWORD,
    admin: process.env.CORREO_ADMIN,
  },
};

// Detiene el arranque si falta algo indispensable. La llama server.js (no se
// ejecuta al importar, para que las pruebas unitarias no necesiten .env).
env.validar = (variables = process.env) => {
  const requeridas = ['JWT_SECRET'];
  if (!variables.DATABASE_URL) requeridas.push('DB_HOST', 'DB_NAME', 'DB_USER');

  // Producción real: no es la demo local de Docker, que usa SEED_DEMO=true.
  const produccion = variables.NODE_ENV === 'production' && variables.SEED_DEMO !== 'true';
  if (produccion) requeridas.push('CORS_ORIGIN');

  const faltan = requeridas.filter((nombre) => !variables[nombre]);
  if (faltan.length) {
    throw new Error(`Faltan variables de entorno: ${faltan.join(', ')}. Revisa tu .env`);
  }

  const secreto = variables.JWT_SECRET;
  if (produccion && (secreto.length < 32 || secreto.startsWith('cambia_este'))) {
    throw new Error('JWT_SECRET debe ser propio, aleatorio y de al menos 32 caracteres');
  }
};

module.exports = env;
