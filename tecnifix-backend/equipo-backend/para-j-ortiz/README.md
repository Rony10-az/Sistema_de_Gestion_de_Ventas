# Para J Ortiz (inventario)

Actualizado al 30 de noviembre de 2026.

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
| Alerta de stock mínimo | ✅ | Servidor SMTP local de prueba y Gmail |
| Catálogo público de la tienda | ✅ | `/tienda`, con pruebas |
| Pantallas con la API real | ✅ | En el navegador, en los tres roles (30/11) |
| Reservas de la tienda (backend) | ✅ | Pruebas y peticiones a la API |
| Correo con un proveedor real | ✅ | Gmail: llegó el aviso (30/11) |

## 3. Lo que se desarrolló el 30/11

No quedan pendientes de inventario.

| Parte | Detalle |
|---|---|
| Base | Migración `005_reservas.sql`: tablas `reservas` y `reserva_detalle` |
| API | `POST /tienda/reservas` (sin sesión) y `GET /reservas` (admin y vendedor) |
| Capas | `reservas` en `routes/`, `controllers/`, `services/`, `repositories/` y `validators/` |
| Protección | `limite-reservas.middleware.js`: 10 envíos por IP cada 15 minutos (`LIMITE_RESERVAS`) |
| Pruebas | `tests/unit` y `tests/integration` de reservas; Bruno: `tienda/reservar` y `reservas/listar` |
| Contrato | [Reservar un pedido](../../../docs/API.md#reservar-un-pedido) |

Fuera de este avance: cambiar el estado de una reserva (no hay ruta) y que la tienda
envíe las reservas (frontend).

## 4. Cambios recientes que te afectan

- **Sesiones:** `auth.middleware` ahora consulta en la base que el usuario siga activo y
  usa su rol actual. En las pruebas se simula (`tests/helpers/sesion-simulada.js`), así
  que tus pruebas no cambian.
- **Errores:** un fallo inesperado responde 500 sin detalles; los tuyos con `status` y
  `campos` se siguen mostrando igual.
- **Tienda:** módulo nuevo `tienda`, que lee `productos` y `categorias` sin modificarlos.
  Si cambias columnas de esas tablas, revisa `repositories/tienda.repository.js`.

Antes de seguir: `git pull --rebase origin main`, `npm install` y `npm run db:setup`.
