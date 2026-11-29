# TecniFix · Sistema de gestión de ventas e inventario

Proyecto del curso **Desarrollo de Aplicaciones Web Avanzado** (5to ciclo, Tecsup, 2026-2).

TecniFix: sistema de ventas e inventario para una tienda de repuestos y accesorios, con backend en **Express** (API REST en capas: rutas → controladores →
servicios → repositorios) y frontend en **Next.js**. Base de datos **PostgreSQL**.
Seguridad con **JWT** (autenticación) y **CORS** (control de origen), pensada para
seguir escalando (rate limiting, roles más finos, etc. se añaden sobre esta misma base).

## Estado del proyecto

Actualizado al 29 de noviembre de 2026. ✅ Listo · 🟡 En avance · ⬜ Pendiente

| Módulo | Backend | Frontend | Responsables (backend · frontend) |
|---|---|---|---|
| Base de datos (11 tablas y datos de prueba) | ✅ | — | Rony |
| Login y permisos por rol | ✅ Login, bloqueo, límite de intentos y roles | ✅ Login y menú por rol | Rony · Oscar (diseño: Gabriel) |
| Usuarios | ✅ | ⬜ En construcción | Rony · Yakeli y Adriana |
| Categorías y proveedores | ✅ | ✅ Listados, alta y edición | Jerónimo · Gabriel |
| Productos | ✅ | ✅ Listado, alta, detalle, edición y estado | Jerónimo · Gabriel |
| Compras, ajustes y kardex | ✅ | ✅ Registro y consulta de compras, ajustes y kardex | Jerónimo · Gabriel |
| Alerta de stock mínimo | ✅ Correo opcional | ✅ Indicador y filtro de stock bajo en Productos | Jerónimo · Gabriel |
| Clientes | ✅ | 🟡 Lista, alta, edición y ficha | Yakeli y Adriana |
| Ventas | ✅ | 🟡 Historial y comprobante; **falta la caja** | Yakeli y Adriana |
| Pagos y reportes | ✅ | 🟡 Funciones listas; **faltan las pantallas** | Yakeli y Adriana |
| Dashboard | ✅ Usa los reportes | ⬜ Sin diseñar | Yakeli y Adriana |
| Despliegue | ⬜ Backend y base | 🟡 Demo en Vercel con datos de prueba | Rony · Oscar |
| Tienda pública | 🟡 Catálogo listo; faltan reservas | 🟡 Con datos de prueba | Jerónimo · Oscar |
| Pruebas automáticas en cada push (GitHub Actions) | ✅ | ✅ Lint y build | Rony |

Con la API real se probaron en el navegador (29/11): compra, historial y comprobante de
venta, alta de cliente y anulación.

## Lo que falta (importante)

En orden de urgencia:

| # | Pendiente | Quién | Listo cuando |
|---|---|---|---|
| 1 | Caja `/ventas/nueva` | Yakeli y Adriana (bloque B) | Se registra una venta desde la pantalla y baja el stock |
| 2 | Dashboard y reportes | Yakeli y Adriana (bloque A) | Muestran las ventas hechas |
| 3 | Pantalla de usuarios | Yakeli y Adriana (bloque A) | El admin crea un usuario y este inicia sesión |
| 4 | Probar todo con la API real y los tres roles | Todos | `NEXT_PUBLIC_USE_MOCKS=false` sin errores |
| 5 | Decidir y preparar el despliegue del backend y la base | Rony, con el docente | La demo funciona en la nube, o el docente acepta la local |
| 6 | Presentación: guion, diapositivas y diagramas al día | Todos | Ensayo completo |
| 7 | Probar las **pantallas** de inventario con la API real en los tres roles (la API ya está probada) | Jerónimo | Sin errores, con el stock correcto |
| 8 | Probar el correo de stock mínimo con un servidor SMTP real | Jerónimo | Llega el aviso al administrador |
| 9 | Conectar la tienda al catálogo público, ya disponible en `/tienda` (opcional) | Oscar | La tienda muestra el stock de la base |

Después, si queda tiempo: diseño de las demás pantallas (Gabriel), catálogo público y
reservas de la tienda (Oscar y backend). El reparto de pantallas está en la
[guía del frontend](tecnifix-frontend/equipo-frontend/README.md).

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

`db:setup` crea las 11 tablas del modelo y los datos de prueba, con un usuario por rol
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
| Tienda (sin sesión) | `GET /tienda/categorias` · `GET /tienda/productos` · `GET /tienda/productos/:id` |

El frontend consume la API vía `NEXT_PUBLIC_API_URL` (ver `tecnifix-frontend/.env.example`).

## Estructura del repositorio

```
Sistema_de_Gestion_de_Ventas/
├── docs/                 → contrato de la API, modelo E-R, diagramas y notas del equipo
├── tecnifix-backend/     → API REST con Express (ver tecnifix-backend/README.md)
├── tecnifix-frontend/    → Interfaz con Next.js (ver tecnifix-frontend/README.md)
└── docker-compose.yml    → base de datos, backend y frontend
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
