// Carga el .env y apunta a la base de pruebas.
require('dotenv').config();

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'secreto-solo-para-pruebas';
process.env.DB_NAME = process.env.DB_NAME_TEST || 'tecnifix_test';
// Las pruebas nunca usan una base en la nube, aunque el .env tenga DATABASE_URL.
process.env.DATABASE_URL = '';
process.env.SEED_DEMO = 'true';
