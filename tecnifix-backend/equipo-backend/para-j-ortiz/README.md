# Para J Ortiz (inventario)

Actualizado al 29 de noviembre de 2026.

**Estado de la nota del 27/11: cumplida.** No queda nada pendiente de aquel aviso.

## 1. Puntos del aviso anterior

| Punto | Estado |
|---|---|
| La migración coincide con tus módulos | ✅ Confirmado en tu respuesta del 27/11 |
| `verificarRol` en las rutas de inventario | ✅ Revisado, con pruebas |
| Ventas usa `registrarSalida` y `registrarDevolucion` | ✅ `ventas.service.js` las usa al vender y al anular |
| La pantalla de productos lee `{ data, total, pagina, limite }` | ✅ Corregida en frontend |

## 2. Requisitos de inventario

| Requisito | Estado | Cómo se comprobó |
|---|---|---|
| Categorías, proveedores y productos | ✅ | Pruebas y flujo por API en los tres roles |
| Compras, ajustes y kardex | ✅ | Pruebas y flujo por API |
| Alerta de stock mínimo | ✅ | Servidor SMTP local de prueba |
| Catálogo público de la tienda | ✅ | `/tienda`, con pruebas |
| Pantallas con la API real | 🟡 Parcial | En el navegador: registrar compra, kardex y listados de productos, categorías y proveedores |
| Correo con un proveedor real | ⬜ | Falta |

## 3. Lo que te queda

- [ ] En las pantallas: crear y editar productos, categorías y proveedores, desactivar y
      ajustar stock, entrando con cada rol.
- [ ] Probar el correo con un proveedor SMTP real (pasos en
      [el README del backend](../../README.md#correo-de-stock-mínimo-opcional)). Las
      credenciales van solo en tu `.env`.

## 4. Cambios recientes que te afectan

- **Sesiones:** `auth.middleware` ahora consulta en la base que el usuario siga activo y
  usa su rol actual. En las pruebas se simula (`tests/helpers/sesion-simulada.js`), así
  que tus pruebas no cambian.
- **Errores:** un fallo inesperado responde 500 sin detalles; los tuyos con `status` y
  `campos` se siguen mostrando igual.
- **Tienda:** módulo nuevo `tienda`, que lee `productos` y `categorias` sin modificarlos.
  Si cambias columnas de esas tablas, revisa `repositories/tienda.repository.js`.

Antes de seguir: `git pull --rebase origin main`, `npm install` y `npm run db:setup`.
