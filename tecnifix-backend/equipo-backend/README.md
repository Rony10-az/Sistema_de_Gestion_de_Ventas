# TecniFix · Guía para continuar el backend

Qué está listo, qué falta y cómo trabajar. No escribas aquí contraseñas, tokens ni datos
personales: todo el que tenga acceso al repositorio puede leerlo.

Actualizado al 5 de diciembre de 2026.

## 1. Listo

- [x] Base local: `npm run db:setup` crea las 14 tablas de negocio y los datos de prueba
- [x] API y PostgreSQL publicadas en Render (`render.yaml`), con CORS para Vercel y `/health`
- [x] Catálogo de demostración en la base publicada: 25 productos y 7 categorías (`datos-demo/catalogo_demo.sql`)
- [x] Un usuario de prueba por rol
- [x] Login con JWT y permisos por rol (`verificarRol`)
- [x] Categorías, proveedores y productos (`precio_compra`, `precio_venta`, stock mínimo)
- [x] Compras, ajustes de stock y kardex, en transacción
- [x] Alerta de stock mínimo por correo (opcional)
- [x] Usuarios (solo admin), bloqueo por intentos, límite de login y sesiones revocables
- [x] Clientes, ventas, anulación, pago simulado y reportes
- [x] Catálogo público de la tienda (`/tienda`)
- [x] Errores sin detalles internos (500) y 404 en JSON
- [x] Contrato de todas las rutas en `docs/API.md`
- [x] Pruebas, colección de Bruno, Docker y GitHub Actions

Detalle del inventario en [`../README.md`](../README.md#módulo-de-inventario).
Cambios de roles sobre inventario:
Estado de inventario y avisos: [nota para J Ortiz](para-j-ortiz/README.md) (cumplida).

## 2. Pendiente

Lista completa y ordenada por prioridad: [PENDIENTES.md](PENDIENTES.md).

### Base, usuarios y seguridad (Rony)

- [x] Login: 401 con clave incorrecta y cuentas desactivadas
- [x] Bloqueo tras 5 intentos fallidos (423) y límite de peticiones en el login (429)
- [x] Rutas de usuarios (solo admin) y se quitó `/auth/register`
- [x] Cortar las sesiones abiertas de un usuario desactivado o con rol cambiado
- [x] Errores inesperados con 500 sin detalles internos, y 404 en JSON
- [x] Contrato de auth y usuarios en `docs/API.md`
### Antes de entregar

- [x] Despliegue en la nube (obligatorio según la rúbrica): Render
- [x] Conexión a la base en la nube (`DATABASE_URL` y SSL) y `TRUST_PROXY` para el límite por IP
- [x] `CORS_ORIGIN` con la URL del frontend en Vercel
- [x] Ruta `/health` para comprobar que la API está viva
- [x] No cargar los usuarios de prueba en producción (`SEED_DEMO=false`)
- [x] Rechazar el `JWT_SECRET` de ejemplo al arrancar
- [ ] Probar el login de los tres roles en Vercel
- [ ] Rotar la contraseña de la base (`ADMIN_PASSWORD` se deja: es de prueba)
- [ ] Revisar la fecha de caducidad de la base gratuita
- [ ] Repetir el flujo completo contra la API publicada

Detalle y orden de prioridad en [PENDIENTES.md](PENDIENTES.md).

### Inventario (Jerónimo)

- [x] Flujo probado contra la API por rol: alta y edición, compra, ajuste, kardex y stock bajo
- [x] Envío del correo de stock mínimo comprobado con un servidor SMTP local de prueba
- [x] Catálogo público de la tienda: `/tienda/categorias`, `/tienda/productos` y `/tienda/productos/:id`
- [x] Pantallas de inventario con la API real en los tres roles (30/11)
- [x] Correo probado con Gmail: llegó el aviso (30/11)

> **Aviso para Jerónimo (29/11/2026):** se agregó el módulo `tienda`
> (`routes`, `controller`, `service`, `repository` y `validator`), su registro en
> `routes/index.js`, pruebas, Bruno y la sección "Tienda" de `docs/API.md`. No se cambió
> tu código de inventario. Haz `git pull --rebase origin main` antes de seguir.

### Clientes, ventas, pagos y reportes (Yakeli y Adriana)

- [x] Clientes: validación, DNI o RUC, búsqueda, paginación, 404 e historial
- [x] Ventas: IGV, detalle, pago y descuento de stock en **una sola transacción**
- [x] Anulación de ventas (devuelve el stock): `PATCH /ventas/:id/anular`, solo admin
- [x] `/pagos/simular`: solo aprueba o rechaza; `POST /ventas` guarda venta y pago
- [x] Dashboard y reportes: `/reportes/resumen` y `/reportes/productos-mas-vendidos`
- [x] Contrato de clientes, ventas, pagos y reportes en `docs/API.md`

### Por conversar con frontend

- [x] Catálogo público para la tienda (`/tienda`)
- [x] Columnas opcionales `marca`, `codigo_fabricante`, `gtin` e `imagen_url` (30/11)
- [ ] Columna `slug` (por ahora la tienda usa el `id`)
- [x] Reservas de la tienda: `POST /tienda/reservas` y `GET /reservas` (la tienda y el panel ya las usan; falta probarlas en la API publicada)

Los pedidos completos están en
[`docs/pendientes-backend.md`](../../docs/pendientes-backend.md).

### Respuestas a los pedidos de frontend

- **Pedido 1, login con 401:** hecho. El 423 por bloqueo también.
- **Pedido 5, catálogo público:** hecho como se propuso, sin las columnas opcionales
  (ver "Tienda" en [`docs/API.md`](../../docs/API.md)).
- **Pedido 3, usuarios:** hecho, como se propuso (ver [`docs/API.md`](../../docs/API.md)).
  `/auth/register` ya no existe: se puede quitar `register` de `services/auth.service.js`.
- **Pedido 2, contrato:** ya están en [`docs/API.md`](../../docs/API.md) clientes, ventas,
  pagos y reportes. El de auth y usuarios también.
  - `POST /ventas` recibe `cliente_id` (opcional en una boleta; obligatorio y con RUC en una
    factura), `tipo_comprobante`, `metodo_pago` (`efectivo`, `tarjeta` o `yape`),
    `referencia_pago` (solo con tarjeta) e `items`. Guarda venta y pago juntos y responde la
    venta completa, con `serie_numero`, `subtotal`, `igv`, `total` e `items`.
  - Sin stock responde 409 con el producto: `Stock insuficiente para <producto>`.
  - `POST /pagos/simular` solo aprueba o rechaza y no guarda nada. La tarjeta se rechaza
    únicamente con la referencia de prueba `4000000000000002`; `POST /ventas` aplica la
    misma regla.
  - Anulación: `PATCH /ventas/:id/anular`, solo admin, con `{ "motivo": "..." }` opcional.
    Devuelve el stock y deja una entrada en el kardex.
  - Reportes: `/reportes/resumen` y `/reportes/productos-mas-vendidos`, con las rutas de
    `docs/frontend-vistas.md`.

## 3. Cómo está organizado

```
routes → middlewares → controllers → services → repositories → PostgreSQL
```

| Capa | Hace | No hace |
|---|---|---|
| `routes/` | URL, verbo y middlewares | Reglas de negocio |
| `controllers/` | Lee la petición y responde | SQL |
| `services/` | Reglas de negocio | Usar `req` o `res` |
| `repositories/` | SQL parametrizado (`$1`, `$2`) | Validar reglas |
| `validators/` | Esquemas de datos (`zod`) | Consultar la base |

Nombres: `modulo.capa.js` (ej. `ventas.service.js`).

## 4. Cómo agregar una funcionalidad

1. Anotar la ruta en `docs/API.md`: qué recibe, qué responde y qué roles la usan.
2. Actualizar `main`: `git pull --rebase origin main`.
3. Escribir en este orden: `repository` → `service` → `validator` → `controller` → `routes`.
   En las rutas, usar `verificarRol(...)` después de `authMiddleware`.
4. Registrar el router nuevo en `src/routes/index.js`.
5. Añadir pruebas en `tests/` y las peticiones en `bruno/`.
6. `npm test`, commit, `git pull --rebase origin main` y push a `main`.

Está terminada cuando valida los datos, comprueba el rol, responde con el formato
acordado, tiene pruebas y está documentada.

Un cambio en la base es una migración nueva (`007_...sql` en adelante); no se edita una ya subida.
Los commits siguen la forma `tipo(backend): resumen`, con viñetas que expliquen los cambios.

## 5. Formato de respuestas

| Caso | Respuesta |
|---|---|
| Listado | `{ "data": [], "total": 0, "pagina": 1, "limite": 10 }` |
| Error | `{ "error": "mensaje" }` |
| Validación | `{ "error": "Datos inválidos", "campos": { "documento": "..." } }` |
| Login | `{ "token": "...", "usuario": { } }` |

Códigos: 200, 201, 400, 401 (sin sesión), 403 (rol sin permiso), 404, 409 (stock
insuficiente o duplicado), 423 (cuenta bloqueada), 429 (demasiados intentos) y 500
(fallo inesperado, sin detalles).

Roles: `admin`, `vendedor`, `almacenero`. Rutas sin prefijo `/api/`.

Todos los módulos cumplen el formato.

## 6. Ponerlo a funcionar

Antes de trabajar y antes de cada push: `git pull --rebase origin main`. Después del
`git pull`, ejecuta `npm install` y `npm run db:setup`. Se trabaja directamente en `main`.

Requisitos: Node 22, PostgreSQL 17 (o Docker Desktop) y Git. Desde `tecnifix-backend/`:

```powershell
npm install
npm run env:init      # crea .env; luego escribe tu DB_PASSWORD
npm run db:setup      # crea la base, migra y carga datos de prueba
npm run dev           # http://localhost:4000
```

Cada computadora usa su propia base local. El `.env` no se sube. Si ya tenías tablas
creadas antes, cambia `DB_NAME` en tu `.env` y vuelve a ejecutar `npm run db:setup`.

**Comprobar que funciona:**

| Comando o dirección | Resultado esperado |
|---|---|
| `npm run db:check` | `Conexión correcta` |
| `GET /productos` con sesión (Bruno) | Lista paginada de productos de prueba |
| `npm test` | Pruebas en verde |
| Colección de `../bruno/` | Cada petición con su estado esperado |

Con Docker se levantan base, backend y frontend; ver el README de la carpeta principal
(la base queda en el puerto 5434).

## 7. Cómo usa ventas el inventario

No se edita `productos.repository.js`: se llaman estas funciones dentro de la
transacción de la venta, con los productos ordenados por id.

```js
const { enTransaccion } = require('../repositories/inventario.repository');
const productosRepository = require('../repositories/productos.repository');
const inventarioService = require('./inventario.service');

await enTransaccion(async (client) => {
  // Bloquea los productos y devuelve precio_venta, stock y activo.
  const productos = await productosRepository.bloquearPorIds(client, ids);
  // ...insertar la venta y su detalle con el mismo client...
  for (const { producto_id, cantidad } of itemsOrdenados) {
    // Sin stock lanza un error 409 y se deshace toda la transacción.
    await inventarioService.registrarSalida(client, {
      producto_id, cantidad, referencia: `venta:${serieNumero}`, usuario_id,
    });
  }
});
```

Después de que la venta se guarde (fuera de la transacción), se pide la alerta de
stock mínimo, sin `await`:

```js
inventarioService.avisarStockBajo(items); // [{ producto_id, cantidad }]
```

El correo se activa con `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` y
`CORREO_ADMIN` en tu `.env` (ver `.env.example`). Sin ellos la API funciona igual.

Al anular una venta se usa `registrarDevolucion`, con los mismos datos. En el kardex la
cantidad lleva signo: positiva si el stock sube y negativa si baja.

## 8. Recomendaciones

- Completar el flujo desde las pantallas: la caja es lo que falta para vender sin Bruno.
- No subir a `main` con pruebas fallando y revisar la pestaña **Actions** tras el push.
- Integrar seguido con frontend, apagando los datos de prueba módulo por módulo.
- Confirmar con el docente el despliegue: la rúbrica pide la nube y hoy la base es local.

## Referencias

`docs/modelo-er.png`, `docs/frontend-vistas.md` y `docs/plan-tecnico.html` (documento de
apoyo; aún menciona Supabase y Render). Detalle de pruebas en `../tests/README.md`.
