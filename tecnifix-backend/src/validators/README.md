# validators

Reglas de validación de cada módulo (`modulo.validator.js`) con `zod`. Cada archivo
exporta los middlewares que usan sus rutas; dejan los datos limpios en `res.locals` y
responden 400 con `{ "error": "Datos inválidos", "campos": { } }`.

| Módulo | Estado |
|---|---|
| `auth`, `usuarios`, `categorias`, `proveedores`, `productos`, `compras`, `inventario`, `clientes`, `ventas`, `pagos`, `reportes`, `tienda` | ✅ |
