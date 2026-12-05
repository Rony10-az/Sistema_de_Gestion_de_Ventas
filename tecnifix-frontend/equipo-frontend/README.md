# TecniFix · Guía para continuar el frontend

Cómo poner a funcionar el frontend, cómo está organizado, qué falta y quién lo hace.
No escribas aquí contraseñas, tokens ni datos personales: todo el que tenga acceso al repositorio puede leerlo.

**Última actualización:** 5 de diciembre de 2026 · **Demo en línea:** https://tecnifix-frontend.vercel.app (con la API real de Render)

> [!IMPORTANT]
> **Presentación:** los ocho rediseños del panel y el flujo de tienda y reservas están verificados con la API local.
> Para ensayar, sigue [Conectar la tienda](conectar-tienda.md). Los resultados y lo que queda para publicar con datos
> reales están en el [informe de Gabriel](informe-gabriel.md). Adriana y Yakeli [ya terminaron sus páginas](guia-diseno-ventas.md).

## 1. Ponerlo a funcionar

Requisitos: Node 22 y Git. Desde `tecnifix-frontend/`:

```powershell
npm install
Copy-Item .env.example .env.local
npm run dev           # http://localhost:3000
```

Con `NEXT_PUBLIC_USE_MOCKS=true` (valor por defecto) funciona **sin el backend**, con los datos de `src/mocks/`.
Usuarios de prueba, contraseña `tecnifix123`:

| Rol | Correo |
|---|---|
| Administrador | `admin@tecnifix.pe` |
| Vendedor | `vendedor@tecnifix.pe` |
| Almacenero | `almacen@tecnifix.pe` |

Para usar la API real: levanta el backend (`../tecnifix-backend/equipo-backend/README.md`), pon
`NEXT_PUBLIC_USE_MOCKS=false` en `.env.local` y reinicia `npm run dev`. Con Docker se levanta todo junto desde la
carpeta principal (`docker compose up --build`; ver el README principal).

> Después de `git pull`, si alguien agregó paquetes, corre `npm install` otra vez. Si `npm run build` falla con
> "Cannot find module for page", borra la carpeta `.next` y vuelve a compilar.

**Comprobar que funciona:**

| Prueba | Resultado esperado |
|---|---|
| http://localhost:3000 | Tienda pública: la bóveda se abre y muestra los productos |
| Ícono de usuario → "Acceso del personal" (o `/login`) | Login del panel |
| Entrar como Administrador | Menú con las 9 secciones |
| Entrar como Vendedor y abrir `/usuarios` | "No tienes acceso a esta sección" |
| `npm run lint` | Sin errores |
| `npm run build` | Compila sin errores (lo mismo revisa el CI en cada push a `main`) |

## 2. Cómo está organizado

La aplicación tiene **dos caras**:

| Parte | Rutas | Para quién |
|---|---|---|
| Tienda pública | `/`, `/catalogo`, `/catalogo/[slug]` | Clientes: ven productos con stock real, arman el carrito y reservan |
| Panel interno | `/login`, `/dashboard`, `/productos`, `/ventas`, … | Personal: admin, vendedor y almacenero |

```
página (app/) → componentes del módulo → services/ → lib/fetcher.js → API
                                              └→ mocks/ (si USE_MOCKS=true)
```

| Carpeta | Hace | No hace |
|---|---|---|
| `app/(tienda)/` | Portada, catálogo y ficha de producto de la tienda pública | Pedir sesión |
| `app/(panel)/<modulo>/` | Arma la pantalla, maneja estados y permisos de botones | `fetch` directo, `<main>` propio, menú |
| `components/<modulo>/` | Piezas de la pantalla: tablas, formularios, diálogos | Llamar a la API |
| `components/tienda/` | Cabecera con mega menú, buscador, carrito, tarjetas, bóveda, chat y sello | Nada del panel |
| `components/tienda/movimiento/` | Scroll suave, transición entre páginas y escenarios que se quedan fijos al desplazar | Contenido de las secciones |
| `components/ui/` | Componentes genéricos (shadcn/ui y comunes) | Lógica de negocio. Antes de cambiarlos, avisar a Oscar |
| `services/` | Llama a la API o al mock con la forma del contrato | JSX ni estados de React |
| `mocks/` | Datos de prueba con los nombres de campos de la base | Lógica de pantallas |
| `lib/` | `fetcher`, `mock`, `formato`, `roles`, `cargador-imagenes` | Nada de un módulo. Antes de cambiarlos, avisar a Oscar |

Nombres: páginas `page.js`, componentes en PascalCase (`TablaProductos.jsx`), services `modulo.service.js`,
mocks `modulo.mock.js`. Textos de la interfaz en español.

## 3. Guía de estilo (inspirada en hodl.swiss)

*Describe cómo está hecho el diseño actual y sirve de referencia. No es obligatoria en los rediseños: exploren sus ideas.*

Fondo negro, acento magenta → violeta, títulos en **Outfit** y textos en **Nunito Sans**. Los botones, tarjetas,
tablas, campos y badges de `components/ui/` **ya tienen el estilo**: si los usas, tu pantalla se ve igual que el resto.
No pongas colores sueltos (`bg-purple-500`): usa las clases de abajo o los colores del tema (`primary`, `muted`, etc.).

| Clase o componente | Para qué |
|---|---|
| `<Button>` | Píldora con degradado y brillo. `variant="outline"` para la acción secundaria |
| `<Card>` | Tarjeta de vidrio oscuro con borde de luz |
| `<EncabezadoPagina etiqueta="Inventario" titulo="Productos">` | Título de cada página con etiqueta pequeña arriba |
| `degradado-marca` | Fondo con el degradado de la marca (botones, avatares, íconos destacados) |
| `texto-marca` | Resalta una parte de un título con el degradado |
| `etiqueta` | Texto pequeño en monoespaciada y mayúsculas (`01 — VENTAS`) |
| `vidrio` | Superficie de vidrio oscuro para paneles y ventanas |
| `animate-aparecer` | El bloque aparece subiendo (para la carga de la página) |
| `<Revelar retraso={n}>` (`components/tienda/Revelar.jsx`) | Aparece al hacer scroll, escalonado de 90 ms en 90 ms |
| `app/(tienda)/tienda.css` | Estilos solo de la tienda (clases `th-`): títulos, botones, cajas con esquinas, escenarios y sección clara |
| `shadow-brillo` | Brillo magenta debajo de un elemento destacado |

Toda animación nueva debe respetar `prefers-reduced-motion` (las clases de arriba ya lo hacen).

**Escenarios de la tienda:** una sección con la clase `th-escenario` y el hook `useEscenario` se queda fija mientras se
desplaza. Las piezas que se mueven se marcan con `{...anim('entra', 0.3)}` y el motor solo toca esas piezas (así el
scroll no recalcula toda la sección). Solo se activa en pantallas de 1024 × 620 o más; en celular se muestra en columna.

**Fluidez:** no usar `backdrop-blur` ni `blur-*` en la tienda, no animar nada que quede oculto y poner `th-cerca` (con su
alto aproximado en `--estimado`, sin contar el relleno) a las secciones normales largas.

**Reflector:** las cajas `th-caja` y los títulos `th-titulo` reciben solos un destello (`movimiento/Brillos.jsx`).

**Bóveda de la portada:** escena 3D con `three` en `components/tienda/boveda/` (los productos de cada pedestal se
eligen en `BovedaHero.jsx`). En celular, con "menos movimiento" o sin gráficos se muestra la versión dibujada
(`inicio/EscenaBoveda.jsx`). El scroll suave usa `lenis`. Corre `npm install` después de bajar los cambios.

**Datos inventados:** el beneficio por referido, el programa de reciclaje, las reseñas, las calificaciones y el contacto de
la portada son inventados para la demostración (`mocks/tienda.mock.js`), aunque en pantalla ya no dicen "ejemplo". Hay
que reemplazarlos antes de usarlos como una tienda real. El contador de Navidad sí es real. Los videos de fondo de
`public/video/` son animaciones propias.

## 4. Cómo agregar una pantalla

1. Revisar en `docs/frontend-vistas.md` sus campos, validaciones, ruta de la API y qué rol la usa.
2. Revisar en `docs/API.md` si el backend ya documentó la ruta (el inventario ya está completo).
3. Crear o completar el mock del módulo (`src/mocks/<modulo>.mock.js`) con datos realistas de la tienda.
4. Escribir el service: si `USAR_MOCKS`, usa `simular` y `paginar`; si no, `apiFetch` (ejemplo en `../README.md`).
5. Crear los componentes del módulo en `src/components/<modulo>/`.
6. Crear la página con `EncabezadoPagina` y los tres estados (`TablaCargando`, `EstadoVacio`, `EstadoError`).
7. Validar los formularios en el navegador con `CampoFormulario` **y** mostrar los errores de `campos` que devuelve la
   API (el backend vuelve a validar).
8. `npm run lint`, `npm run build`, `git pull --rebase origin main`, commit, push y aviso en `#tecnifix-avisos`.

Está terminada cuando muestra los tres estados, valida los datos, respeta los permisos del rol, se ve bien en
el celular, compila sin errores y funciona tanto con los datos de prueba como con la API real.

Los commits siguen la forma `tipo(frontend): resumen`, con viñetas que expliquen los cambios.

## 5. Lo que el frontend espera de la API

Es el mismo formato acordado con backend (`docs/API.md`, "Reglas comunes"):

| Caso | Respuesta |
|---|---|
| Listado | `{ "data": [], "total": 0, "pagina": 1, "limite": 10 }` |
| Error | `{ "error": "mensaje" }` → `ApiError` con `status` y `message` |
| Validación | `{ "error": "Datos inválidos", "campos": { } }` → `error.campos` |
| Login | `{ "token": "...", "usuario": { "id", "nombre", "email", "rol" } }` |

El `fetcher` cierra la sesión solo si la API responde 401. El login acepta 400 y 401 como clave incorrecta
mientras el backend pasa a 401.

**Cambios del modelo (migración 002 de backend) que hay que respetar en los mocks:** `productos.precio` ahora es
`precio_venta`; los productos tienen `sku`, `categoria_id`, `precio_compra`, `stock_minimo` y `activo`; los pagos
solo aceptan `efectivo`, `tarjeta` y `yape`; las ventas tienen `fecha` (antes `creado_en`), `serie_numero`,
`tipo_comprobante`, `subtotal`, `igv` y `estado` (`pagada` o `anulada`).

## 6. Estado actual

| Parte | Estado | Quién |
|---|---|---|
| Base: Tailwind, shadcn/ui, tema estilo hodl.swiss, layout del panel, menú por rol y componentes comunes | **Listo** | Oscar |
| Tienda pública: portada, catálogo, ficha, carrito y buscador `Ctrl+K` | **Verificada con API local**. Vercel ya usa la API de Render (25 productos); falta probar una reserva real allí | Oscar · conexión: Gabriel |
| Reservas en el panel | **Verificadas con API local** en `/reservas` | Gabriel |
| Login, páginas de error, menú lateral y barra superior | **Rediseñados** | Gabriel |
| Productos, categorías, proveedores, compras, ajustes y kardex | **Rediseñados** | Gabriel |
| Dashboard, reportes y usuarios | **Rediseñados y probados con la API real** | Adriana y Yakeli · sigue Gabriel |
| Caja, historial, comprobante, anulación, clientes y ficha | **Rediseñados y probados con la API real** | Adriana y Yakeli · sigue Gabriel |
| Despliegue en Vercel | **Listo** (se actualiza a pedido) | Oscar |

## 7. Lo que falta hacer

> [!IMPORTANT]
> Lo pendiente del frontend está a cargo de **Gabriel (Haro)**. El detalle está en [su guía](guia-diseno-gabriel.md).
> Este reparto reemplaza al de `docs/frontend-vistas.md`.

| # | Tarea | Listo cuando |
|---|---|---|
| 1 | Apuntar Vercel a la API cuando backend comparta la URL HTTPS | Se registra y consulta una reserva desde la demo publicada |
| 2 | Confirmar fuentes de contenido de tienda e integrar la cuenta de Icecat del proyecto | Las fotos, reseñas, promociones y datos de contacto corresponden a TecniFix |
| 3 | Completar la prueba de usabilidad y repetir el flujo publicado | Se registran resultados en PC y celular con los tres roles |

**Apoyo:** Oscar revisa los push, actualiza esta guía y despliega en Vercel. Adriana y Yakeli responden dudas sobre sus
pantallas. Lo que falle en el backend se le avisa a Rony.

## 8. Estado del diseño

| Página | Diseño | Quién |
|---|---|---|
| `/`, `/catalogo`, `/catalogo/[slug]` | **Propio** | Oscar |
| `/login`, errores, menú lateral y barra superior | **Propio** | Gabriel |
| `/productos`, `/categorias`, `/proveedores`, `/compras` | **Propio** | Gabriel |
| `/dashboard`, `/reportes`, `/usuarios` | **Rediseñados** | Gabriel |
| `/ventas/nueva`, `/ventas`, `/ventas/[id]` | **Rediseñados** | Gabriel |
| `/clientes`, `/clientes/[id]` | **Rediseñados** | Gabriel |
| Tienda: "Mi reserva", contacto y ubicación | **No existen**; las reservas ya se guardan en el backend, sin consulta para el cliente | Por definir |

## 9. Lo que se le pidió al backend

El detalle, con el estado de cada punto, está en **`docs/pendientes-backend.md`**. Resumen:

| Tema | Estado |
|---|---|
| 11 tablas del modelo | **Hecho** (migración 002) |
| Motivo del ajuste de stock | **Hecho** (columna `motivo`) |
| Contrato y paginación de inventario | **Hecho** (`docs/API.md`) |
| Login con clave incorrecta → 401, bloqueo (423) y límite de intentos (429) | **Hecho** |
| Contrato de clientes, ventas, pagos y reportes en `docs/API.md` | **Hecho** |
| Contrato de auth y usuarios en `docs/API.md` | **Hecho** |
| Rutas de usuarios (listar, crear, editar y desbloquear; solo admin) | **Hecho** |
| Rutas de dashboard y reportes (`/reportes/resumen` y `/reportes/productos-mas-vendidos`) | **Hecho** |
| Rutas públicas para la tienda (catálogo sin sesión) | **Conectadas en local** (`/tienda`) |
| Reservas de la tienda | **Conectadas en local** desde el carrito y consultables en el panel |
| CORS con la URL de Vercel | Pendiente |

## 10. Quién toca qué

En esta etapa **Gabriel (Haro) puede modificar todo `tecnifix-frontend/`**. Los demás avisan antes de editar una
pantalla, para no pisarse.

- Antes de tocar la tienda o archivos compartidos (`app/globals.css`, `tailwind.config.js`, `components/ui/`,
  `context/`, `lib/`, `package.json`), Gabriel avisa a Oscar.
- El equipo frontend trabaja directo en `main`: `git pull --rebase origin main` antes de cada commit y de cada push.
- Si se instala un paquete, se avisa al equipo para que corra `npm install`.
- Nadie del equipo frontend toca `tecnifix-backend/`: lo que se necesita se anota en `docs/pendientes-backend.md`.
- Las notas de trabajo van en `notas/` de la raíz (no se sube).

## 11. Recomendaciones

- Rediseñar sin romper lo que ya funciona.
- Probar cada pantalla con los tres roles antes de subirla.
- Mantener los mocks con la misma forma que el contrato: es lo que permite conectar sin rehacer pantallas.
- Avisar en `#tecnifix-avisos` cada vez que se sube algo, y en `docs/pendientes-backend.md` lo que se necesita de backend.
- Si el CI de GitHub marca error en tu push, arréglalo antes de seguir (corre `npm run lint` y `npm run build`).

## Referencias

`docs/frontend-vistas.md` (cada pantalla con sus campos), `docs/API.md` (contrato), `docs/modelo-er.png`,
`docs/pendientes-backend.md`, `docs/plan-tecnico.html` y `../README.md` (componentes comunes y ejemplos de código).
