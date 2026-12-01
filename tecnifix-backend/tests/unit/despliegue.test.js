// Configuración para publicar: conexión, validación del entorno y /health.

jest.mock('../../src/config/database', () => ({ query: jest.fn(), on: jest.fn() }));
const request = require('supertest');
const pool = require('../../src/config/database');
const conexion = require('../../src/config/conexion');
const env = require('../../src/config/env');
const app = require('../../src/app');

describe('conexión a PostgreSQL', () => {
  test('DATABASE_URL tiene prioridad sobre DB_*', () => {
    expect(conexion({ url: 'postgres://x/y', host: 'otro' })).toEqual({
      connectionString: 'postgres://x/y',
    });
  });

  test('con SSL verifica el certificado solo si se da uno', () => {
    expect(conexion({ ssl: true }).ssl).toEqual({ rejectUnauthorized: false });
    expect(conexion({ ssl: true, sslCa: 'CERT' }).ssl).toEqual({ ca: 'CERT' });
    expect(conexion({}).ssl).toBeUndefined();
  });
});

describe('validación del entorno', () => {
  const produccion = {
    NODE_ENV: 'production',
    DATABASE_URL: 'postgres://x/y',
    CORS_ORIGIN: 'https://ejemplo.test',
    JWT_SECRET: 'a'.repeat(40),
  };

  test('acepta una configuración completa de producción', () => {
    expect(() => env.validar(produccion)).not.toThrow();
  });

  test.each([
    ['sin CORS_ORIGIN', { CORS_ORIGIN: '' }, 'CORS_ORIGIN'],
    ['con un secreto corto', { JWT_SECRET: 'corto' }, 'JWT_SECRET'],
    ['con el secreto de ejemplo', { JWT_SECRET: `cambia_este_valor${'x'.repeat(30)}` }, 'JWT_SECRET'],
    ['sin base de datos', { DATABASE_URL: '' }, 'DB_HOST'],
  ])('en producción no arranca %s', (_caso, cambio, mensaje) => {
    expect(() => env.validar({ ...produccion, ...cambio })).toThrow(mensaje);
  });

  test('la demo local de Docker no exige un secreto largo', () => {
    expect(() =>
      env.validar({ ...produccion, SEED_DEMO: 'true', JWT_SECRET: 'corto', CORS_ORIGIN: '' })
    ).not.toThrow();
  });
});

describe('GET /health', () => {
  test('responde 200 sin sesión cuando la base contesta', async () => {
    pool.query.mockResolvedValue({ rows: [] });
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ estado: 'ok' });
  });

  test('responde 503 sin detalles si la base falla', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    pool.query.mockRejectedValue(new Error('password authentication failed'));
    const res = await request(app).get('/health');
    expect(res.status).toBe(503);
    expect(res.body).toEqual({ estado: 'sin base de datos' });
  });
});
