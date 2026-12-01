// Estado de la API para el proveedor de despliegue. Sin sesión y sin datos internos.

const { Router } = require('express');
const pool = require('../config/database');

const router = Router();

router.get('/', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ estado: 'ok' });
  } catch (error) {
    console.error('Health:', error.message);
    res.status(503).json({ estado: 'sin base de datos' });
  }
});

module.exports = router;
