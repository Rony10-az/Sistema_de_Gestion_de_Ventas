# Pruebas HTTP con Bruno

1. Levanta la API (`npm run dev` o Docker).
2. En Bruno: **Open Collection** y elige esta carpeta.
3. Selecciona el entorno **local**.
4. En **auth**, ejecuta *Iniciar sesion*: guarda el token.
5. Corre cada carpeta, o toda la colección, en orden.

Se usa el administrador de los datos de prueba (`admin@tecnifix.pe`).

Las carpetas `ventas`, `pagos` y `reportes` registran, anulan y consultan ventas, y
`tienda` prueba el catálogo público y envía una reserva sin token; `reservas` la lista.

Si fallas la contraseña 5 veces, la cuenta se bloquea 15 minutos.
