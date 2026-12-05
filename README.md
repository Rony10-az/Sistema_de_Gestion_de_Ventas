# TecniFix · Sistema de gestión de ventas e inventario

Proyecto del curso **Desarrollo de Aplicaciones Web Avanzado** (5to ciclo, Tecsup, 2026-2).

TecniFix: sistema de ventas e inventario para una tienda de repuestos y accesorios, con backend en **Express** (API REST en capas: rutas → controladores →
servicios → repositorios) y frontend en **Next.js**. Base de datos **PostgreSQL**.
Seguridad con **JWT** (autenticación) y **CORS** (control de origen), pensada para
seguir escalando (rate limiting, roles más finos, etc. se añaden sobre esta misma base).

## Estado del proyecto

Actualizado al 5 de diciembre de 2026. ✅ Listo · 🟡 En avance · ⬜ Pendiente

**En línea:**
- Frontend: https://tecnifix-frontend.vercel.app (usa la API real)
- API: https://tecnifix-api.onrender.com (`/health` para comprobarla). PostgreSQL también en Render.

> [!IMPORTANT]
> **Después del `git pull`, ejecuten `npm run db:setup`** en `tecnifix-backend/` (o `docker compose up --build -d`).
> Sin la migración `006`, las pantallas de productos fallan.
>
> **Estado de la entrega · 5 de diciembre**
>
> | Punto | Estado | Detalle |
> |---|---|---|
> | API y PostgreSQL en la nube | ✅ Publicadas en Render | `/health` responde `ok`, 14 tablas de negocio, migraciones `001` a `006` y CORS para Vercel |
> | Vercel con la API real | ✅ | `NEXT_PUBLIC_USE_MOCKS=false`: la tienda lista los productos de la base publicada |
> | Catálogo publicado | ✅ 25 productos y 7 categorías | 5 `ICE-*` (sin foto) y 20 `TFX-*` con foto, cargados con [`catalogo_demo.sql`](tecnifix-backend/src/database/datos-demo/catalogo_demo.sql). Precios de compra y stock son de ejemplo |
> | Administrador y cuentas | 🟡 | El admin existe en Render. Falta probar el login de cada rol y borrar `ADMIN_PASSWORD` |
> | Tienda y reservas | ✅ Local · 🟡 Render | Verificadas con la API local. Falta registrar una reserva real contra la API publicada |
> | Contenido de tienda e Icecat | ⬜ Pendiente | Cuenta del proyecto, imágenes autorizadas y contenido real de promociones, contacto, reseñas, chat y boletín |
>
> En modo API el menú de la tienda se arma con las categorías de la base (secciones **Catálogo** y **Ayuda**); las cinco
> secciones del mock solo aparecen con `NEXT_PUBLIC_USE_MOCKS=true`.
> Pasos en la [guía de la tienda](tecnifix-frontend/equipo-frontend/conectar-tienda.md), la
> [guía de despliegue](docs/DESPLIEGUE.md) y [arquitectura y despliegue](docs/ARQUITECTURA_Y_DESPLIEGUE.md).

**Avance del frontend · Gabriel (Haro).** Ocho pantallas del panel rediseñadas y flujo principal verificado con la API
real. Consulta el [informe de verificación](tecnifix-frontend/equipo-frontend/informe-gabriel.md) y la
[guía del equipo](tecnifix-frontend/equipo-frontend/guia-diseno-gabriel.md).

| Módulo | Backend | Frontend | Responsables (backend · frontend) |
|---|---|---|---|
| Base de datos (14 tablas de negocio y datos iniciales) | ✅ | — | Rony |
| Login y permisos por rol | ✅ Login, bloqueo, límite de intentos y roles | ✅ Login rediseñado y menú por rol | Rony · Oscar y Gabriel |
| Páginas de error | ✅ Errores en JSON, sin detalles internos | ✅ 404 y 500 ilustradas, 403 en el panel y vistas de 405, 406 y otros | Rony · Gabriel |
| Usuarios | ✅ | ✅ Lista, alta, edición y desbloqueo | Rony · Yakeli y Adriana |
| Categorías y proveedores | ✅ | ✅ Listados, alta y edición, rediseñados | Jerónimo · Gabriel |
| Productos | ✅ | ✅ Listado, alta, detalle, edición, estado y datos del catálogo | Jerónimo · Gabriel |
| Compras, ajustes y kardex | ✅ | ✅ Registro y consulta de compras, ajustes y kardex, rediseñados | Jerónimo · Gabriel |
| Alerta de stock mínimo | ✅ Correo opcional, probado con Gmail | ✅ Indicador y filtro de stock bajo en Productos | Jerónimo · Gabriel |
| Clientes | ✅ | ✅ Lista, alta, edición, eliminación y ficha con historial | Yakeli y Adriana |
| Ventas | ✅ | ✅ Caja, historial, comprobante y anulación con motivo | Yakeli y Adriana |
| Pagos y reportes | ✅ | ✅ Pago simulado en la caja y pantalla de reportes | Yakeli y Adriana |
| Dashboard | ✅ Usa los reportes | ✅ Una vista para administrador, vendedor y almacenero | Yakeli y Adriana |
| Despliegue | ✅ API y base en Render | ✅ Vercel con la API real | Rony · Oscar |
| Tienda pública | ✅ Catálogo y reservas | ✅ Conectada a la API; catálogo de 25 productos en Render | Jerónimo · Oscar y Gabriel |
| Pruebas automáticas en cada push (GitHub Actions) | ✅ | ✅ Lint y build | Rony |

El 30/11 se probó el flujo del panel con Express y PostgreSQL en escritorio y a 390 px.
El administrador creó y desbloqueó una cuenta, el almacenero ingresó stock, el vendedor
registró una venta desde caja y el administrador la anuló. Se comprobó el comprobante,
el historial del cliente, la devolución de existencias y el acceso según el rol.

### Avance del 30/11 · pedidos de la tienda (Jerónimo)

| Desarrollado | Detalle |
|---|---|
| Datos de producto | Migración `006_identificadores_producto.sql`: `marca`, `codigo_fabricante`, `gtin` e `imagen_url`, opcionales. Si no se envían al editar, se conservan |
| Catálogo público | `/tienda/productos` entrega los cuatro campos |
| Productos para Icecat | `ICE-001` a `ICE-005`: Logitech K120 y M185, Dell P2422H, Kingston A400 y Samsung 970 EVO Plus, con los códigos del piloto de Gabriel |

El backend se comprobó con `npm test` sobre una base temporal. El frontend ya pide los campos al crear y editar.
Queda configurar la cuenta de Icecat del proyecto y cargar las imágenes autorizadas.

### Avance del 30/11 · inventario y reservas (Jerónimo)

| Desarrollado | Resultado | Cómo se comprobó |
|---|---|---|
| Pantallas de inventario con la API real | ✅ Sin errores | 44 pasos en Chrome con los tres roles: alta y edición, compra, ajuste, stock bajo, desactivar, reactivar y accesos denegados |
| Reservas de la tienda: `POST /tienda/reservas`, `GET /reservas` y `PATCH /reservas/:id/estado` (atender o cancelar) | ✅ Backend listo | Pruebas unitarias y de integración, y 12 peticiones en Thunder Client |
| Correo de stock mínimo con un servidor SMTP real | ✅ Llegó el aviso | Gmail con contraseña de aplicación, ajustando el stock hasta el mínimo |

Las reservas usan las migraciones `005_reservas.sql` y `007_reserva_cliente.sql` (`npm run db:setup`), no descuentan stock
y admiten 10 envíos por IP cada 15 minutos. Contrato en
[`docs/API.md`](docs/API.md#reservar-un-pedido).

## Frontend: todas las vistas

| Vista | Dirección | A cargo | ¿Hecha? | Diseño |
|---|---|---|---|---|
| Portada de la tienda | `/` | Oscar · conexión: Gabriel | ✅ API local | ✅ Propio |
| Catálogo | `/catalogo` | Oscar · conexión: Gabriel | ✅ API local | ✅ Propio |
| Ficha de producto | `/catalogo/[slug]` | Oscar · conexión: Gabriel | ✅ API local | ✅ Propio |
| Login | `/login` | Gabriel | ✅ | ✅ Propio |
| Errores 404, 500, 403 y otros | `/errores` | Gabriel | ✅ | ✅ Propio |
| Menú lateral y barra superior | todo el panel | Gabriel | ✅ | ✅ Propio |
| Productos (lista, nuevo, detalle) | `/productos` | Gabriel | ✅ | ✅ Propio |
| Categorías | `/categorias` | Gabriel | ✅ | ✅ Propio |
| Proveedores | `/proveedores` | Gabriel | ✅ | ✅ Propio |
| Compras (lista, nueva, detalle) | `/compras` | Gabriel | ✅ | ✅ Propio |
| Reservas en el panel | `/reservas` | Gabriel | ✅ API local | ✅ Panel |
| Dashboard | `/dashboard` | Adriana y Yakeli · rediseño: Gabriel | ✅ | ✅ Rediseñado |
| Reportes | `/reportes` | Adriana y Yakeli · rediseño: Gabriel | ✅ | ✅ Rediseñado |
| Usuarios | `/usuarios` | Adriana y Yakeli · rediseño: Gabriel | ✅ | ✅ Rediseñado |
| Caja | `/ventas/nueva` | Adriana y Yakeli · rediseño: Gabriel | ✅ | ✅ Rediseñada |
| Historial de ventas | `/ventas` | Adriana y Yakeli · rediseño: Gabriel | ✅ | ✅ Rediseñado |
| Comprobante | `/ventas/[id]` | Adriana y Yakeli · rediseño: Gabriel | ✅ | ✅ Rediseñado |
| Clientes y ficha | `/clientes` y `/clientes/[id]` | Adriana y Yakeli · rediseño: Gabriel | ✅ | ✅ Rediseñados |

El [informe de Gabriel](tecnifix-frontend/equipo-frontend/informe-gabriel.md) distingue las comprobaciones por pantalla.
La tienda de Vercel consulta la API publicada en Render; la local, la API de tu equipo. La columna «API local» indica que
la comprobación del equipo fue en local; falta repetirla en la URL pública.

## Lo que falta (importante)

En orden de urgencia:

Ya hechos: API y PostgreSQL publicadas, CORS para Vercel, Vercel con la API real y catálogo de 25 productos.

| # | Pendiente | Quién | Listo cuando |
|---|---|---|---|
| 1 | Probar el login de admin, vendedor y almacenero en Vercel; rotar la contraseña de la base (`ADMIN_PASSWORD` es de prueba y puede quedarse) | Rony | Los tres roles entran y ven solo lo suyo |
| 2 | Cargar proveedor, cliente, una compra y una venta desde el panel | Equipo | Reportes, dashboard y kardex muestran datos coherentes |
| 3 | Registrar y consultar una **reserva real** contra la API publicada | Gabriel · Oscar | La reserva aparece en `/reservas` del panel |
| 4 | Repetir el flujo completo (compra, venta, anulación, reportes, reserva) en la URL pública | Todos | Sin errores |
| 5 | Probar Icecat con `ICE-001` a `ICE-005` y definir las fuentes de promociones, contacto, reseñas, chat y boletín | Oscar · Gabriel | La tienda muestra contenido real en sus secciones |
| 6 | Revisar la fecha de caducidad de la base gratuita de Render | Rony | Fecha anotada y plan B si caduca antes de la entrega |
| 7 | Completar UX/UI, repetir las pruebas de tienda en PC y celular y hacer una prueba con una persona ajena al desarrollo | Gabriel · equipo frontend | Resultados de lint, build, Lighthouse y usabilidad registrados |
| 8 | Ensayar la presentación y actualizar el informe final | Todos | Se demuestra el flujo completo |

La tienda registra una reserva y el personal la consulta en el panel (verificado en local). El detalle del frontend está en la
[guía del equipo](tecnifix-frontend/equipo-frontend/README.md).

Arquitectura, tecnologías y despliegue: [`docs/ARQUITECTURA_Y_DESPLIEGUE.md`](docs/ARQUITECTURA_Y_DESPLIEGUE.md).
Material para la presentación (rúbrica, guion de la demo y desafíos): [`docs/PRESENTACION.md`](docs/PRESENTACION.md).

Detalle y pendientes: [backend](tecnifix-backend/equipo-backend/README.md) ·
[frontend](tecnifix-frontend/equipo-frontend/README.md) ·
[pedidos de frontend a backend](docs/pendientes-backend.md) ·
[contrato de la API](docs/API.md).

El inventario (categorías, proveedores, productos, compras, ajustes, kardex y alerta de
stock) está explicado en
[el README del backend](tecnifix-backend/README.md#módulo-de-inventario). Responsable:
Jerónimo ([sus commits](https://github.com/Rony10-az/Sistema_de_Gestion_de_Ventas/commits/main?author=jort-tec-snt)).

## Cómo levantar el proyecto

```bash
# Backend
cd Sistema_de_Gestion_de_Ventas/tecnifix-backend
npm install
npm run env:init     # luego escribe tu DB_PASSWORD en .env
npm run db:setup
npm run dev

# Frontend (en otra terminal)
cd Sistema_de_Gestion_de_Ventas/tecnifix-frontend
cp .env.example .env.local
npm install
npm run dev
```

`db:setup` crea las tablas del modelo (14 de negocio) y los datos de prueba, con un usuario por rol
(contraseña `tecnifix123`, solo para desarrollo local): `admin@tecnifix.pe`,
`vendedor@tecnifix.pe` y `almacen@tecnifix.pe`.

**Si ya tenías una base con tablas creadas antes**, usa una nueva: cambia `DB_NAME` en
`tecnifix-backend/.env` (por ejemplo `tecnifix_local`) y ejecuta `npm run db:setup`.

**Para frontend:** cada uno usa su base local; basta con `npm run db:setup`, sin crear ni
editar migraciones. Para usar la API real, pon `NEXT_PUBLIC_USE_MOCKS=false` en
`tecnifix-frontend/.env.local`. Las rutas de inventario piden iniciar sesión y sus
listados responden `{ data, total, pagina, limite }` (ver [`docs/API.md`](docs/API.md)).

**Correo de stock mínimo (opcional):** para recibir la alerta, sigue
[estos pasos](tecnifix-backend/README.md#correo-de-stock-mínimo-opcional). Sin
configurarlo, todo lo demás funciona.

## Levantar con Docker

Requiere Docker Desktop abierto. Desde la carpeta principal (PowerShell):

```powershell
Copy-Item .env.example .env   # luego cambia los dos valores
docker compose up --build
```

| Parte | Servicio | Dirección |
|---|---|---|
| Frontend (Next.js) | `frontend` | http://localhost:3000 |
| Backend (Express) | `backend` | http://localhost:4000 |
| Base de datos (PostgreSQL 17) | `db` | `localhost:5434` (cambiable con `POSTGRES_PORT`) |

El backend aplica las migraciones y datos de prueba al arrancar. La base de Docker es
distinta a la de tu PostgreSQL instalado y se conserva en el volumen `datos_db`.

- El frontend usa la API real. Para los datos de prueba: `NEXT_PUBLIC_USE_MOCKS=true`
  en `.env` y `docker compose up --build`.
- Después de un `git pull`, reconstruye con `docker compose up --build -d`.
- Detener: `docker compose down`
- Borrar también los datos: `docker compose down -v`
- Solo la base (para correr el código con `npm run dev`): `docker compose up -d db`, y en
  `tecnifix-backend/.env` usa `DB_PORT=5434` y la contraseña de `POSTGRES_PASSWORD`.

## Convención de rutas

Las rutas de la API **no llevan el prefijo `/api/`**. Son rutas simples y directas por
dominio, con parámetros dinámicos donde corresponde:

| Dominio | Rutas |
|---|---|
| Auth | `POST /auth/login` |
| Usuarios | `GET` `POST /usuarios` · `PUT /usuarios/:id` · `PATCH /usuarios/:id/desbloquear` |
| Categorías | `GET` `POST /categorias` · `PUT /categorias/:id` |
| Proveedores | `GET` `POST /proveedores` · `PUT /proveedores/:id` |
| Productos | `GET` `POST /productos` · `GET` `PUT` `DELETE /productos/:id` |
| Compras | `GET` `POST /compras` · `GET /compras/:id` |
| Inventario | `POST /inventario/ajustes` · `GET /productos/:id/movimientos` |
| Clientes | `GET` `POST /clientes` · `GET` `PUT` `DELETE /clientes/:id` · `GET /clientes/:id/ventas` |
| Ventas | `GET` `POST /ventas` · `GET /ventas/:id` · `PATCH /ventas/:id/anular` |
| Pagos | `POST /pagos/simular` |
| Reportes | `GET /reportes/resumen` · `GET /reportes/productos-mas-vendidos` |
| Tienda (sin sesión) | `GET /tienda/categorias` · `GET /tienda/productos` · `GET /tienda/productos/:id` · `POST /tienda/reservas` |
| Reservas | `GET /reservas` · `PATCH /reservas/:id/estado` |

El frontend consume la API vía `NEXT_PUBLIC_API_URL` (ver `tecnifix-frontend/.env.example`).

## Estructura del repositorio

```
Sistema_de_Gestion_de_Ventas/
├── docs/                 → API.md, ARQUITECTURA_Y_DESPLIEGUE.md, DESPLIEGUE.md, modelo E-R y diagramas
├── tecnifix-backend/     → API REST con Express (ver tecnifix-backend/README.md)
│   └── src/database/     → migraciones, seeds/ (se aplican con db:seed) y datos-demo/ (carga manual)
├── tecnifix-frontend/    → Interfaz con Next.js (ver tecnifix-frontend/README.md)
├── .github/workflows/    → ci.yml: pruebas, lint y build en cada push (no despliega)
├── render.yaml           → plano de Render: base tecnifix-db y servicio tecnifix-api
└── docker-compose.yml    → base de datos, backend y frontend en local
```

Cada carpeta (`tecnifix-backend/`, `tecnifix-frontend/`) es independiente: su propio `package.json`,
su propio `.env`, y se levanta por separado.

## Fase actual vs. arquitectura objetivo

El diagrama de arquitectura del curso plantea un sistema final en **microservicios**
(auth-service, catalog-service, sales-service, ai-service, cada uno con su propia base
de datos, detrás de un API Gateway, con CI/CD a Vercel/Render). Esa es la meta de escalado.

**La estructura actual es un monolito modular**: un solo backend Express con capas
`routes/controllers/services/repositories`, organizado **por dominio** (auth,
usuarios, categorías, proveedores, productos, compras, inventario, clientes, ventas,
pagos, reportes). Se eligió así porque:

- Es la base que pide la tarea ahora mismo (MVC + repositorios + servicios).
- Al estar separado por dominio desde el inicio, cada carpeta de dominio puede
  "graduarse" más adelante a su propio microservicio sin reescribir la lógica interna:
  solo se mueve la carpeta y se le pone su propio `server.js` y su propia base de datos.
- El frontend ya habla con el backend por HTTP (fetch a rutas simples), así que el día
  que el backend se parta en servicios detrás de un Gateway, el frontend casi no cambia.

## Stack

| Capa | Tecnología |
|---|---|
| Frontend | Next.js (React) |
| Backend | Node.js + Express |
| Base de datos | PostgreSQL |
| Autenticación | JWT (contraseñas con bcrypt), roles, bloqueo por intentos |
| Protección | helmet, express-rate-limit |
| Contenedores | Docker Compose |
| Validación | zod |
| Correo | nodemailer |
| Pruebas | Jest + Supertest, colección de Bruno |
| Seguridad de origen | CORS |
| Configuración | dotenv (`.env`) |
| Recarga en desarrollo | nodemon |
