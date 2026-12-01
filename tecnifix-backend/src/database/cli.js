// Herramienta de base de datos. Se usa con los scripts de package.json:
//   npm run env:init    crea .env desde .env.example
//   npm run db:check    prueba la conexión
//   npm run db:create   crea la base local si no existe
//   npm run db:migrate  aplica las migraciones pendientes
//   npm run db:seed     carga los datos de prueba pendientes (no en producción)
//   npm run db:admin    crea el primer administrador con ADMIN_EMAIL y ADMIN_PASSWORD

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { Client } = require('pg');
const conexion = require('../config/conexion');

const RAIZ = path.join(__dirname, '..', '..');

function envInit() {
  const destino = path.join(RAIZ, '.env');
  if (fs.existsSync(destino)) {
    console.log('.env ya existe, no se modifica.');
    return;
  }
  const contenido = fs
    .readFileSync(path.join(RAIZ, '.env.example'), 'utf8')
    .replace(/^JWT_SECRET=.*$/m, `JWT_SECRET=${crypto.randomBytes(32).toString('hex')}`);
  fs.writeFileSync(destino, contenido);
  console.log('.env creado. Revisa DB_PASSWORD antes de continuar.');
}

async function check() {
  const pool = require('../config/database');
  try {
    const { rows } = await pool.query('SELECT current_database() AS base, version() AS version');
    console.log(`Conexión correcta a "${rows[0].base}" (${rows[0].version.split(',')[0]})`);
  } finally {
    await pool.end();
  }
}

async function create() {
  const env = require('../config/env');
  if (env.db.url) {
    console.log('Hay DATABASE_URL: la base la crea el proveedor, no se hace nada.');
    return;
  }
  // Se conecta a la base "postgres", que siempre existe, para crear la nuestra.
  const { database } = env.db;
  const client = new Client({ ...conexion(env.db), database: 'postgres' });
  await client.connect();
  try {
    const { rowCount } = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [database]);
    if (rowCount) {
      console.log(`La base "${database}" ya existe.`);
    } else {
      await client.query(`CREATE DATABASE ${client.escapeIdentifier(database)}`);
      console.log(`Base "${database}" creada.`);
    }
  } finally {
    await client.end();
  }
}

// Ejecuta en orden los .sql de una carpeta que aún no estén registrados.
// Cada archivo corre en su propia transacción: se aplica completo o nada.
async function aplicar(carpeta) {
  const pool = require('../config/database');
  const client = await pool.connect().catch(async (error) => {
    await pool.end();
    throw error;
  });
  try {
    await client.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
      nombre TEXT PRIMARY KEY,
      aplicado_en TIMESTAMP NOT NULL DEFAULT NOW()
    )`);
    const { rows } = await client.query('SELECT nombre FROM schema_migrations');
    const hechos = new Set(rows.map((fila) => fila.nombre));
    const directorio = path.join(__dirname, carpeta);
    const pendientes = fs
      .readdirSync(directorio)
      .filter((archivo) => archivo.endsWith('.sql') && !hechos.has(`${carpeta}/${archivo}`))
      .sort();

    if (!pendientes.length) console.log(`${carpeta}: nada pendiente.`);

    for (const archivo of pendientes) {
      try {
        await client.query('BEGIN');
        await client.query(fs.readFileSync(path.join(directorio, archivo), 'utf8'));
        await client.query('INSERT INTO schema_migrations (nombre) VALUES ($1)', [`${carpeta}/${archivo}`]);
        await client.query('COMMIT');
        console.log(`${carpeta}: aplicado ${archivo}`);
      } catch (error) {
        await client.query('ROLLBACK');
        throw new Error(`${archivo}: ${error.message}`);
      }
    }
  } finally {
    client.release();
    await pool.end();
  }
}

async function seed() {
  const env = require('../config/env');
  if (!env.datosDemo) {
    console.log('Producción: no se cargan datos de prueba (SEED_DEMO=true para forzarlo).');
    return;
  }
  await aplicar('seeds');
}

// Primer administrador de una base sin datos de prueba. Si ya hay un admin
// activo no hace nada, así que puede ejecutarse en cada arranque.
async function admin() {
  const { ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NOMBRE = 'Administrador' } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    console.log('admin: sin ADMIN_EMAIL y ADMIN_PASSWORD, no se crea.');
    return;
  }
  const bcrypt = require('bcryptjs');
  const pool = require('../config/database');
  try {
    const { rowCount } = await pool.query(
      "SELECT 1 FROM usuarios WHERE rol = 'admin' AND activo LIMIT 1"
    );
    if (rowCount) {
      console.log('admin: ya existe un administrador, no se crea otro.');
      return;
    }
    const email = ADMIN_EMAIL.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error('ADMIN_EMAIL no tiene un formato válido');
    }
    if (ADMIN_PASSWORD.length < 12 || Buffer.byteLength(ADMIN_PASSWORD) > 72) {
      throw new Error('ADMIN_PASSWORD debe tener entre 12 y 72 caracteres');
    }
    await pool.query(
      "INSERT INTO usuarios (nombre, email, password_hash, rol) VALUES ($1, $2, $3, 'admin')",
      [ADMIN_NOMBRE, email, await bcrypt.hash(ADMIN_PASSWORD, 10)]
    );
    console.log('admin: administrador creado.');
  } finally {
    await pool.end();
  }
}

const comandos = {
  'env-init': envInit,
  check,
  create,
  migrate: () => aplicar('migrations'),
  seed,
  admin,
};

async function main() {
  const comando = comandos[process.argv[2]];
  if (!comando) throw new Error(`Usa uno de: ${Object.keys(comandos).join(', ')}`);
  await comando();
}

main().catch((error) => {
  console.error('Error:', error.message || error.code);
  process.exitCode = 1;
});
