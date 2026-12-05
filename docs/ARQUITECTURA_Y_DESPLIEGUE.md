# TecniFix · Arquitectura, tecnologías y despliegue

Proyecto del curso **Desarrollo de Aplicaciones Web Avanzado** (5.º ciclo, Tecsup, 2026-2).
Documento elaborado el 5 de diciembre de 2026 a partir del código del repositorio, de
[`plan-tecnico.html`](plan-tecnico.html), de [`DESPLIEGUE.md`](DESPLIEGUE.md) y de los README de cada parte.

> Cuando algo es una **decisión del equipo** se cita su origen. Cuando es una **explicación
> deducida del código** se dice así, para no atribuir al equipo razones que no escribió.

**Contenido**

1. [Qué es TecniFix](#1-qué-es-tecnifix)
2. [Arquitectura](#2-arquitectura)
3. [Tecnologías y por qué se eligieron](#3-tecnologías-y-por-qué-se-eligieron)
4. [Despliegue](#4-despliegue)
5. [Decisiones que cambiaron respecto al plan](#5-decisiones-que-cambiaron-respecto-al-plan)
6. [Estado actual y pendientes](#6-estado-actual-y-pendientes)

---

## 1. Qué es TecniFix

Sistema de **ventas e inventario** para una tienda de repuestos y accesorios de celulares y
computadoras. Resuelve cuatro problemas del plan técnico: se vende lo que ya no hay (stock en
cuaderno o Excel), no se sabe qué se vende más, el precio cambia según quién atiende y las
compras a proveedores no quedan registradas.

Tiene **dos caras**:

| Cara | Rutas | Quién la usa |
|---|---|---|
| **Panel interno** | `/login`, `/dashboard`, `/productos`, `/ventas`, `/compras`, `/clientes`, `/reportes`, `/usuarios`… | Personal: administrador, vendedor y almacenero |
| **Tienda pública** | `/`, `/catalogo`, `/catalogo/[slug]` | Clientes, sin sesión: ven el catálogo y **reservan** para pagar y recoger en tienda |

Flujo del negocio que se demuestra: compra a proveedor → entrada de stock → venta en caja →
cobro → boleta o factura → salida de stock → reportes. Cada movimiento de mercadería deja una
fila en el **kardex** (`movimientos_inventario`).

---

## 2. Arquitectura

### 2.1 Visión general: cliente-servidor en tres piezas

Tres piezas separadas que se comunican por HTTP y JSON. Es un **monolito modular**: un solo
backend ordenado por dominios, que puede dividirse más adelante.

```mermaid
flowchart LR
  subgraph Usuarios
    A[Administrador]
    V[Vendedor]
    L[Almacenero]
    C[Cliente de la tienda]
  end

  subgraph Vercel
    F["Frontend · Next.js 14<br/>panel interno + tienda pública"]
  end

  subgraph Render
    B["Backend · Express<br/>API REST en capas"]
    D[("PostgreSQL<br/>14 tablas de negocio")]
  end

  A & V & L --> F
  C --> F
  F -- "HTTPS + JSON<br/>Bearer JWT (panel)" --> B
  B -- "SQL (pg) · red interna" --> D
```

| Pieza | Carpeta | Dónde corre en producción |
|---|---|---|
| Frontend | `tecnifix-frontend/` | Vercel — <https://tecnifix-frontend.vercel.app> |
| Backend (API) | `tecnifix-backend/` | Render — <https://tecnifix-api.onrender.com> |
| Base de datos | `tecnifix-backend/src/database/` | PostgreSQL gestionado en Render (`tecnifix-db`) |

Estructura del repositorio:

```
Sistema_de_Gestion_de_Ventas/
├── docs/                  contrato de la API, modelo E-R, diagramas, despliegue
├── tecnifix-backend/      API REST (Express)
├── tecnifix-frontend/     interfaz (Next.js)
├── docker-compose.yml     base de datos + backend + frontend en local
├── render.yaml            plano de despliegue en Render
└── .github/workflows/     CI: pruebas y compilación en cada push
```

### 2.2 Backend: capas

Cada petición atraviesa las mismas capas, organizadas **por dominio** (`auth`, `usuarios`,
`categorias`, `proveedores`, `productos`, `compras`, `inventario`, `clientes`, `ventas`,
`pagos`, `reportes`, `tienda`, `reservas`).

```mermaid
flowchart LR
  P[Petición HTTP] --> M["Middlewares<br/>helmet · cors · límite de intentos<br/>sesión JWT · rol"]
  M --> R["routes/<br/>URL + verbo"]
  R --> VA["validators/<br/>zod"]
  VA --> CO["controllers/<br/>lee req, arma la respuesta"]
  CO --> SE["services/<br/>reglas de negocio"]
  SE --> RE["repositories/<br/>SQL y transacciones"]
  RE --> DB[(PostgreSQL)]
  M -. errores .-> E["error.middleware<br/>JSON sin detalles internos"]
```

| Capa | Hace | No hace |
|---|---|---|
| `routes/` | Define URL y verbo, conecta con el controlador | SQL ni reglas de negocio |
| `controllers/` | Lee `req`, llama al service, responde (código + JSON) | SQL ni reglas de negocio |
| `services/` | Reglas: stock, IGV, permisos, hash de contraseñas, firma de JWT | Conocer `req`/`res` ni escribir SQL |
| `repositories/` | Única capa que sabe que la base es PostgreSQL | Validar reglas de negocio |
| `validators/` | Valida los datos de entrada de cada módulo (zod) | Consultar la base |
| `middlewares/` | Sesión, rol, límites, errores | — |

Reglas de convención: las rutas **no llevan prefijo `/api/`** (`/ventas`, `/productos`…), y los
listados paginados responden `{ data, total, pagina, limite }`. El contrato completo está en
[`API.md`](API.md).

**Por qué importa esta separación** (del plan técnico): como el SQL vive solo en
`repositories/` y cada dominio tiene sus propios archivos, un dominio puede «graduarse» más
adelante a su propio servicio sin reescribir su lógica.

### 2.3 Recorrido de una venta

Ejemplo del plan técnico: el vendedor cobra la boleta `B001-000142`.

1. En `/ventas/nueva` el vendedor arma el carrito, elige cliente y pulsa **Cobrar**.
2. `ventas.service.js` (frontend) llama al `fetcher`: `POST /ventas` con `Authorization: Bearer <token>`.
3. **CORS** comprueba que la petición venga del dominio del frontend.
4. **Sesión**: se decodifica el JWT y se comprueba en la base que el usuario siga activo y con su rol actual. Sin token válido → `401`.
5. **Rol**: solo pasan administrador y vendedor. El almacenero recibe `403`.
6. **Validación** (zod): al menos un producto, cantidades positivas.
7. El **service** calcula subtotal, IGV (18 %) y total con los **precios de la base**, no con los que mandó el navegador.
8. El **repository** abre una **transacción**: bloquea el stock de los productos (`SELECT … FOR UPDATE`), inserta venta y detalle, descuenta stock y escribe el kardex. Si un producto no alcanza se hace `ROLLBACK` y se responde `409`.
9. Responde `201` con el comprobante; el frontend lo muestra y el dashboard ya incluye la venta.

### 2.4 Frontend

Next.js con App Router y **tres grupos de rutas** con su propio layout:

| Grupo | Contenido |
|---|---|
| `(tienda)` | Portada, catálogo y ficha de producto. Sin sesión |
| `(publico)` | Login |
| `(panel)` | Pantallas internas, protegidas por sesión y rol |

Flujo dentro del frontend:

```
página (app/) → componentes del módulo → services/ → lib/fetcher.js → API
                                              └→ mocks/  (solo si NEXT_PUBLIC_USE_MOCKS=true)
```

- **`lib/fetcher.js`** es el único punto que llama a `fetch`: arma la URL con `NEXT_PUBLIC_API_URL`, adjunta el token y convierte los errores en `ApiError`. Si la API responde `401`, cierra la sesión.
- **`context/AuthContext`** guarda el JWT y el rol; el menú y los botones se ocultan según el rol (el backend igual rechaza con `403`).
- **Tienda pública con la API.** `services/tienda.service.js` pide el catálogo (`/tienda/categorias` y `/tienda/productos`, de 100 en 100) y envía la reserva a `POST /tienda/reservas`. **`context/CatalogoTiendaContext`** lo carga una vez y lo comparte con la tienda, con estados `cargando`, `listo` y `error` (con reintento). La API no trae `slug`, así que la URL de una ficha usa el `id` del producto.
- **Carrito y reserva.** **`context/CarritoContext`** guarda el carrito en `localStorage` (con otra clave en modo API que en la demo), admite hasta 20 productos distintos y 100 unidades por producto, igual que la API. `FormularioReserva` valida nombre, DNI o RUC y celular en el navegador, y la API vuelve a validar.
- **Portada según el modo.** Con la API, la portada (`InicioReal`) muestra solo lo que existe: catálogo y buscador reales, y en cada sección sin fuente de datos (promociones, reseñas, contacto) un aviso de «no hay … publicados» en vez de contenido inventado. La portada animada con textos de ejemplo queda solo para la demo.
- **Reservas en el panel.** La pantalla `/reservas` consulta `GET /reservas` (administrador y vendedor), busca por código (`R-000012`), nombre o documento, y permite **Atender** o **Cancelar** una reserva pendiente con `PATCH /reservas/:id/estado`. Al atender, quien reservó queda registrado en **Clientes** (se reutiliza el cliente si ya existe ese documento) y la reserva guarda su `cliente_id`.
- **Modo de datos de prueba** (`NEXT_PUBLIC_USE_MOCKS=true`): cada servicio usa `src/mocks/` con la misma forma que la API, de modo que el frontend funciona sin backend. La demo de Vercel ya **no** usa este modo: se compila con `USE_MOCKS=false` y lee la API de Render.

### 2.5 Modelo de datos (PostgreSQL)

14 tablas de negocio, creadas por las migraciones `001` a `006`:

| Grupo | Tablas |
|---|---|
| Acceso | `usuarios` (rol, intentos fallidos, bloqueo, activo) |
| Catálogo | `categorias`, `productos` (incluye `marca`, `codigo_fabricante`, `gtin`, `imagen_url`) |
| Abastecimiento | `proveedores`, `compras`, `compra_detalle` |
| Ventas | `clientes`, `ventas`, `venta_detalle`, `pagos`, `series_comprobante` |
| Inventario | `movimientos_inventario` (kardex) |
| Tienda pública | `reservas`, `reserva_detalle` |

Diagramas (actualizados el 5 de diciembre de 2026 con las 14 tablas, los tres roles y el despliegue en Render y Vercel):
[`modelo-er.png`](modelo-er.png), [`arquitectura.png`](arquitectura.png) y
[`arquitectura_capas.png`](arquitectura_capas.png).

![Modelo entidad-relación](modelo-er.png)

![Arquitectura general](arquitectura.png)

![Arquitectura por capas](arquitectura_capas.png)

Características relevantes:

- El **stock** solo cambia por compras, ventas, anulaciones y ajustes, y cada cambio deja su fila en el kardex con la cantidad con signo y el stock resultante.
- Una operación que dejaría el stock negativo responde `409`.
- Las **reservas no descuentan stock**: la persona reserva en la tienda en línea, y paga y recoge en la **tienda física**, donde el vendedor registra la venta en Caja y recién ahí se descuenta el stock. La reserva y la venta no están enlazadas; la reserva solo tiene un código (`R-000012`) para ubicarla.
- La numeración de comprobantes (`B001-000142`) sale de `series_comprobante`.

### 2.6 Roles y permisos

| Acción | Administrador | Vendedor | Almacenero |
|---|:-:|:-:|:-:|
| Usuarios y roles | Sí | — | — |
| Productos (crear y editar) | Sí | — | Sí, sin precios |
| Categorías, proveedores y compras | Sí | — | Sí |
| Ajustar stock | Sí | — | — |
| Clientes | Sí | Sí | — |
| Registrar ventas y cobrar | Sí | Sí | — |
| Anular ventas (devuelve el stock) | Sí | — | — |
| Reportes | Sí | — | — |
| Reservas de la tienda (consultar, atender o cancelar) | Sí | Sí | — |

El dashboard muestra una vista distinta por rol.

### 2.7 Seguridad

| Medida | Comportamiento |
|---|---|
| Contraseñas | Cifradas con bcrypt; no hay registro público, las crea el administrador |
| Sesión | JWT; en cada petición se comprueba en la base que el usuario siga activo y su rol vigente (una cuenta desactivada pierde acceso aunque tenga token) |
| Permisos | `verificarRol` en cada ruta |
| Bloqueo de cuenta | 5 contraseñas incorrectas seguidas → bloqueo de 15 minutos (`423`); el administrador puede desbloquear |
| Límite por IP | Intentos de login (`LIMITE_LOGIN`, 20 por 15 min) y reservas de la tienda (`LIMITE_RESERVAS`, 10 por 15 min) → `429` |
| Cabeceras y origen | `helmet` y **CORS** restringido a los orígenes de `CORS_ORIGIN` |
| Inyección SQL | Consultas parametrizadas (`$1`, `$2`…) y validación con zod |
| Errores | Los inesperados responden `500 { "error": "Error interno" }` sin detalles |
| Secretos | Solo en variables de entorno; `.env` está en `.gitignore`; el servidor exige un `JWT_SECRET` válido al arrancar |
| Producción | No se cargan datos de prueba (`SEED_DEMO=false`) y el primer administrador se crea con `ADMIN_*` |

---

## 3. Tecnologías y por qué se eligieron

Las razones marcadas con **(plan)** vienen del apartado «Justificación» de
[`plan-tecnico.html`](plan-tecnico.html) o de los README. Las marcadas con **(código)** son la
función que cumple la herramienta según cómo se usa en el proyecto.

### 3.1 Decisiones de arquitectura

| Decisión | Por qué |
|---|---|
| **Base relacional (PostgreSQL)** | **(plan)** Una venta toca varias tablas a la vez (venta, detalle, stock, kardex). Con una *transacción* se guarda todo o nada, y nunca queda stock descontado de una venta fallida. `SELECT … FOR UPDATE` evita que dos cajas vendan la última unidad a la vez. Las claves foráneas impiden vender un producto o a un cliente inexistente, y los reportes salen con `JOIN` y `GROUP BY`. Los datos tienen estructura estable, así que NoSQL no aporta |
| **Frontend y backend separados** | **(plan)** Los equipos trabajan en paralelo sin tocar el código del otro y solo se comunican por el contrato de la API. Cada parte se despliega en el proveedor que mejor le sirve |
| **API REST en capas** (rutas → controladores → servicios → repositorios) | **(plan)** Es la estructura MVC con repositorios que pide el curso, y deja la lógica de negocio separada del acceso a datos y de HTTP |
| **Monolito modular** | **(README)** Es la base que pide la tarea hoy; al estar separado por dominio, cada módulo puede convertirse más adelante en su propio servicio. La arquitectura objetivo del curso es de **microservicios** (auth, catálogo, ventas, IA) detrás de un API Gateway; se deja como meta de escalado |
| **Contenedores (Docker Compose y Dockerfile)** | **(código)** Cualquier integrante levanta base, backend y frontend con un comando y el mismo entorno; el mismo `Dockerfile` del backend sirve en Render |

### 3.2 Backend

| Tecnología | Uso | Por qué |
|---|---|---|
| **Node.js 22 + Express 4** | Servidor de la API REST | **(plan)** Es el backend con el que arrancó el repositorio. **(código)** Usa el mismo lenguaje (JavaScript) que el frontend, algo útil porque la pareja de ventas rota entre ambas capas |
| **PostgreSQL 17** (`pg`) | Base de datos | Ver §3.1. `pg` permite SQL parametrizado y transacciones explícitas, necesarias para el stock |
| **JWT** (`jsonwebtoken`) | Sesión sin estado | **(plan)** Autenticación por token que el frontend envía como `Bearer`; el backend además revalida el usuario en la base |
| **bcryptjs** | Hash de contraseñas | **(código)** Nunca se guardan contraseñas en claro |
| **zod** | Validación de entradas | **(código)** Un validador por módulo; devuelve errores por campo (`campos`) que el frontend muestra bajo cada input |
| **helmet** | Cabeceras de seguridad HTTP | **(código)** Endurecimiento por defecto |
| **cors** | Control de origen | **(README)** Solo el frontend autorizado puede consumir la API |
| **express-rate-limit** | Límites por IP | **(código)** Frena fuerza bruta en el login y abuso del formulario público de reservas |
| **morgan** | Registro de peticiones | **(código)** Trazas en desarrollo (se silencia en pruebas) |
| **dotenv** | Configuración por entorno | **(código)** Los secretos no van en el repositorio |
| **nodemailer** | Alerta de stock mínimo por correo | **(código)** Opcional: sin configurar, todo lo demás funciona; probado con Gmail y contraseña de aplicación |
| **Jest + Supertest** | Pruebas unitarias y de integración | **(código)** 29 suites y 410 pruebas unitarias; las de integración crean y migran una base `tecnifix_test` |
| **Bruno** | Colección de peticiones manuales (`bruno/`) | **(código)** Prueba de la API por módulo, versionada en el repositorio |
| **nodemon** | Recarga en desarrollo | **(código)** Solo desarrollo |

### 3.3 Frontend

| Tecnología | Uso | Por qué |
|---|---|---|
| **Next.js 14 (App Router) + React 18** | Aplicación web | **(plan)** Páginas por rol con App Router, una sola aplicación para el panel y la tienda pública, y despliegue directo en Vercel |
| **Tailwind CSS 3** | Estilos | **(plan)** Estilos con los colores de la marca definidos como tema |
| **shadcn/ui + Radix UI** | Componentes (diálogos, menús, selects) | **(plan)** Componentes accesibles y personalizables, con el estilo de TecniFix aplicado una sola vez en `components/ui/` |
| **class-variance-authority, clsx, tailwind-merge** | Variantes de componentes | **(código)** Soporte de los componentes de shadcn/ui |
| **lucide-react** | Iconos | **(código)** |
| **sonner** | Avisos (toasts) | **(guía de vistas)** Aviso al guardar o cuando la API falla |
| **next-themes** | Tema | **(código)** |
| **Outfit y Nunito Sans** (`@fontsource-variable`) | Tipografías | **(guía de estilo)** Títulos y textos de la identidad visual; se sirven desde el propio proyecto |
| **three** | Bóveda 3D de la portada | **(guía de estilo)** Escena animada que se carga solo cuando el equipo tiene gráficos; en celular o con «menos movimiento» se muestra una versión dibujada |
| **lenis** | Scroll suave | **(guía de estilo)** Efecto de desplazamiento de la tienda |
| **ESLint (`next lint`)** | Calidad de código | **(código)** Se ejecuta en el CI |

> El gráfico del dashboard está hecho con un componente propio (`GraficoBarras`); no se usó
> una librería de gráficos aunque el plan lo contemplaba.

### 3.4 Infraestructura

| Herramienta | Uso | Por qué |
|---|---|---|
| **GitHub + GitHub Actions** | Repositorio y CI | **(plan)** Un repositorio con una carpeta por capa; en cada push a `main` y en cada Pull Request se ejecutan las pruebas del backend y el lint y build del frontend |
| **Vercel** | Hospeda el frontend | **(plan)** Despliegue nativo de Next.js desde GitHub |
| **Render** | Hospeda la API (Docker) y la base PostgreSQL | **(plan)** Es donde se planeó publicar el backend. **(código)** Con un solo archivo (`render.yaml`) crea la API y la base y conecta `DATABASE_URL` automáticamente; `DESPLIEGUE.md` lo marca como la opción recomendada |
| **Docker / Docker Compose** | Entorno local completo | Ver §3.1 |

---

## 4. Despliegue

### 4.1 Entornos

| Entorno | Cómo se levanta | Para qué |
|---|---|---|
| **Local con Node** | `npm run db:setup` + `npm run dev` en cada carpeta | Desarrollo diario |
| **Local con Docker** | `docker compose up --build` | Todo el sistema con un comando; carga datos de prueba |
| **Producción** | Render (API + base) y Vercel (frontend) | Demostración pública |

### 4.2 Mapa de producción

```mermaid
flowchart LR
  G["GitHub · rama main"] --> CI["GitHub Actions<br/>npm test · lint · build"]
  G -- "despliegue automático" --> V["Vercel<br/>tecnifix-frontend.vercel.app"]
  G -- "Blueprint render.yaml" --> RA["Render · servicio web Docker<br/>tecnifix-api.onrender.com"]
  RA -- "DATABASE_URL<br/>(red interna)" --> RD[("Render · PostgreSQL<br/>tecnifix-db")]
  V -- "HTTPS · CORS_ORIGIN" --> RA
```

### 4.3 Backend y base en Render

El archivo [`render.yaml`](../render.yaml) define dos recursos:

| Recurso | Configuración |
|---|---|
| Base `tecnifix-db` | PostgreSQL, base `sistema_ventas` (Render le añade un sufijo: hoy `sistema_ventas_e9fx`), plan gratuito |
| Servicio `tecnifix-api` | Docker (`tecnifix-backend/Dockerfile`), plan gratuito, comprobación de salud en `/health` |

**Qué hace el contenedor al arrancar** (CMD del `Dockerfile`):

```
migrate  →  seed  →  admin  →  API
```

1. **migrate**: aplica las migraciones `001` a `006` que falten.
2. **seed**: carga datos de prueba solo si `SEED_DEMO=true`. En producción se omite.
3. **admin**: crea el primer administrador solo si aún no existe ninguno, con `ADMIN_*`.
4. **API**: escucha en el puerto configurado.

El contenedor corre como usuario `node` (no `root`) y solo instala dependencias de producción.

**Variables de entorno del servicio:**

| Variable | Valor en producción | Nota |
|---|---|---|
| `DATABASE_URL` | La entrega Render desde `tecnifix-db` | Si existe, se ignoran las `DB_*` |
| `DB_SSL`, `DB_SSL_CA` | `DB_SSL=true` solo si el proveedor lo exige | En la red interna de Render no hace falta |
| `JWT_SECRET` | Generado por Render (`generateValue`) | 32 caracteres o más; el servidor no arranca con un valor débil |
| `CORS_ORIGIN` | `https://tecnifix-frontend.vercel.app` | Sin barra final; admite varios separados por coma |
| `TRUST_PROXY` | `1` | Para que los límites por IP vean la IP real tras el proxy de Render |
| `SEED_DEMO` | `false` | Producción empieza vacía |
| `ADMIN_NOMBRE`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Se escriben en el panel de Render | Contraseña de 12 caracteres o más, distinta de las de prueba. Borrar `ADMIN_PASSWORD` tras el primer ingreso |

Las variables con `sync: false` se escriben solo en el panel de Render: **nunca van en el
repositorio ni en el chat**.

### 4.4 Frontend en Vercel

Vercel construye el frontend desde GitHub. Las variables `NEXT_PUBLIC_*` **se fijan al
compilar**, así que cambiarlas exige volver a desplegar.

| Variable | Valor |
|---|---|
| `NEXT_PUBLIC_API_URL` | `https://tecnifix-api.onrender.com` (sin `/` final ni `/api`) |
| `NEXT_PUBLIC_USE_MOCKS` | `false` para usar la API real; `true` para la demo con datos de prueba |

### 4.5 Pasos para publicar (de cero)

1. En Render: **New → Blueprint**, elegir el repositorio. Render lee `render.yaml` y crea la base y el servicio.
2. Escribir `ADMIN_NOMBRE`, `ADMIN_EMAIL` y `ADMIN_PASSWORD` cuando los pida.
3. Esperar el despliegue y abrir `https://<servicio>.onrender.com/health`: debe responder `{"estado":"ok"}`.
4. En Vercel, definir `NEXT_PUBLIC_API_URL` y `NEXT_PUBLIC_USE_MOCKS=false`, y **volver a desplegar**.
5. Entrar al panel con el administrador y crear las cuentas del personal en **Usuarios**.
6. Borrar `ADMIN_PASSWORD` del panel de Render.
7. Cargar categorías, proveedores, productos y una compra desde el panel (producción empieza vacía). Para mostrar la tienda sin
   esperar, aplicar `datos-demo/catalogo_demo.sql` (ver [`DESPLIEGUE.md`](DESPLIEGUE.md#cargar-datos-de-demostración-en-la-base-publicada)).
8. Repetir el flujo completo contra la URL publicada: compra → venta → anulación → reportes → reserva.

### 4.6 Integración continua

[`ci.yml`](../.github/workflows/ci.yml) se ejecuta en cada push a `main` y en cada Pull Request.
**No despliega**: solo verifica.

| Trabajo | Qué hace |
|---|---|
| Backend (pruebas) | PostgreSQL 17 desechable en el propio trabajo, `npm ci` y `npm test` |
| Frontend (lint y build) | `npm ci`, `npm run lint` y `npm run build` con Node 22 |

### 4.7 Docker Compose en local

```powershell
Copy-Item .env.example .env      # luego cambia POSTGRES_PASSWORD y JWT_SECRET
docker compose up --build
```

| Servicio | Dirección |
|---|---|
| Frontend | <http://localhost:3000> |
| Backend | <http://localhost:4000> |
| PostgreSQL 17 | `localhost:5434` (cambiable con `POSTGRES_PORT`) |

Los puertos se publican solo en `127.0.0.1`. Los datos persisten en el volumen `datos_db`. En
Docker local `SEED_DEMO` es `true` por defecto; **nunca debe estarlo en la nube**.

### 4.8 Riesgos y precauciones del despliegue

| Riesgo | Qué hacer |
|---|---|
| El plan gratuito de Render **suspende el servicio** sin uso | Abrir `/health` unos minutos antes de la demo (la primera respuesta tarda ~10 s) |
| La base gratuita de Render **caduca** | Revisar su fecha de caducidad en el panel y planear la entrega |
| La base debe estar en **UTF-8** | Con `LC_CTYPE=C` las categorías con tildes se comparan mal (`LOWER('Revisión')` ≠ `LOWER('REVISIÓN')`) |
| CORS rechaza otros orígenes | Para probar desde `localhost`, agregar `http://localhost:3000` a `CORS_ORIGIN` |
| `SEED_DEMO=true` en la nube crea tres usuarios con contraseña pública | No activarlo; usar `ADMIN_*` |
| Cinco contraseñas incorrectas bloquean la cuenta 15 minutos | Tenerlo presente al ensayar la demo |
| Las `NEXT_PUBLIC_*` se fijan al compilar | Cambiar la URL de la API exige redespliegue del frontend |

---

## 5. Decisiones que cambiaron respecto al plan

| Tema | Plan original | Realidad |
|---|---|---|
| Base de datos en la nube | Supabase (PostgreSQL gestionado, SSL) | **PostgreSQL de Render**, creada por `render.yaml` junto con la API. El código admite cualquier `DATABASE_URL`, así que Supabase u otro proveedor siguen siendo posibles |
| Tablas | 11 | **14**: se añadieron `series_comprobante`, `reservas` y `reserva_detalle` |
| Público de la aplicación | «Sistema interno: los clientes de la tienda no entran» | Se añadió una **tienda pública** sin sesión con catálogo y reservas |
| Despliegue | «main → Vercel y Render automático» | Frontend y API se publican desde GitHub; el CI solo verifica, no despliega |
| Gráficos del dashboard | Librería (p. ej. Recharts) | Componente propio |
| Arquitectura del curso | Microservicios con API Gateway | **Monolito modular** hoy; microservicios como meta |

---

## 6. Estado actual y pendientes

**Verificado el 5 de diciembre de 2026:**

- La API publicada responde `GET /health` → `{"estado":"ok"}`.
- CORS permite `https://tecnifix-frontend.vercel.app`.
- La conexión a la base en la nube **funciona**: 15 tablas (las 14 de negocio y `schema_migrations`) y las migraciones aplicadas.
- El primer administrador (`ADMIN_*`) existe, con rol `admin` y activo.
- El catálogo de la base publicada tiene **25 productos y 7 categorías**: los 5 `ICE-001` a `ICE-005` (categoría `General`, sin foto) y los 20 `TFX-101` a `TFX-120` de [`catalogo_demo.sql`](../tecnifix-backend/src/database/datos-demo/catalogo_demo.sql) (6 categorías, con foto). `GET /tienda/productos` devuelve `total: 25`; `TFX-118` está sin stock a propósito.
- **Vercel ya usa la API publicada** (`NEXT_PUBLIC_USE_MOCKS=false`): la tienda lista los productos de Render. En ese modo la cabecera arma su menú con las categorías de la base (secciones **Catálogo** y **Ayuda**), no con las cinco secciones del mock.
- La tienda pública del frontend quedó conectada a la API (commit `78741c7`, de Gabriel).

**Datos de demostración (importante):** los 20 productos TFX salen del mock de la tienda. Sus **precios de compra son inventados** (65 % del precio de venta) y su **stock se cargó directo, sin compra ni kardex**. Sirven para mostrar la tienda, no para auditar inventario. Para una demo coherente del kardex, registra una compra desde el panel.

**Pendiente:**

| # | Pendiente | Responsable |
|---|---|---|
| 1 | Probar el login de **cada rol** (admin, vendedor, almacenero) en Vercel. El admin existe; el personal se crea desde **Usuarios** con contraseñas de 12 caracteres o más | Rony |
| 2 | Cargar un proveedor, un cliente, una compra y una venta desde el panel, para que reportes y kardex tengan datos | Equipo |
| 3 | Repetir el flujo completo contra la API publicada, incluida una **reserva real** (deja una fila en `reservas`; no hay ruta para borrarla) | Todos |
| 4 | Definir el contenido real de promociones, contacto, reseñas, chat y boletín, y las fotos con Icecat para `ICE-001` a `ICE-005` | Oscar · Gabriel |
| 5 | Quitar `register()` de `services/auth.service.js` del frontend | Frontend |
| 6 | Opcional: borrar `ADMIN_PASSWORD` del panel de Render. El equipo decidió dejarla: es una contraseña de prueba, en un equipo personal y sin datos reales | Rony |
| 7 | Revisar la fecha de caducidad de la base gratuita de Render | Rony |
| 8 | Rotar la contraseña de la base de datos de Render (se compartió en el chat del equipo) y actualizar `DATABASE_URL` | Rony |
| 9 | Opcional: pasar `ICE-001` a `ICE-005` de `General` a su categoría real | Equipo |
