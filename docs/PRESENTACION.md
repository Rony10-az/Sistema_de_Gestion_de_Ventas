# TecniFix · Material para la presentación

Preparado el 5 de diciembre de 2026 contra los puntos que pide el docente (A producto funcional, B diseño técnico,
C presentación). Cada afirmación sale del repositorio o de lo verificado en la API publicada; lo que aún no se ha
probado figura como **pendiente**.

**Enlaces:** tienda y panel <https://tecnifix-frontend.vercel.app> · API <https://tecnifix-api.onrender.com/health>

## 1. Los puntos de la rúbrica, uno por uno

| Punto | Qué mostrar | Dónde está | Estado |
|---|---|---|---|
| A1 App en la nube | Vercel (frontend) y Render (API y PostgreSQL) | [`ARQUITECTURA_Y_DESPLIEGUE.md` §4](ARQUITECTURA_Y_DESPLIEGUE.md#4-despliegue) | ✅ Falta repetir el flujo completo en la URL pública |
| A2 Autenticación y roles | Login, tres roles, bloqueo tras 5 intentos | §2 de este documento y [`ARQUITECTURA_Y_DESPLIEGUE.md` §2.6](ARQUITECTURA_Y_DESPLIEGUE.md#26-roles-y-permisos) | 🟡 Falta probar cada rol en Vercel |
| A3 Variables de entorno | `.env.example`, `render.yaml` (`sync: false`), `JWT_SECRET` validado | [`DESPLIEGUE.md`](DESPLIEGUE.md) | ✅ |
| B1 Modelo E-R | 14 tablas y 15 relaciones | [`modelo-er.png`](modelo-er.png) | ✅ Actualizado el 5/12 |
| B2 Arquitectura | Tres niveles y capas | [`arquitectura.png`](arquitectura.png), [`arquitectura_capas.png`](arquitectura_capas.png) | ✅ Actualizados el 5/12 |
| B3 Por qué relacional | La venta es una transacción: stock, pago y kardex | §4 de este documento y [`ARQUITECTURA_Y_DESPLIEGUE.md` §3](ARQUITECTURA_Y_DESPLIEGUE.md#3-tecnologías-y-por-qué-se-eligieron) | ✅ |
| C1 Demo en vivo | Guion de la sección 2 | Este documento | 🟡 Falta cargar proveedor, cliente, compra y venta, y ensayar |
| C2 Flujo cliente-servidor | Recorrido de una venta | [`ARQUITECTURA_Y_DESPLIEGUE.md` §2.3](ARQUITECTURA_Y_DESPLIEGUE.md#23-recorrido-de-una-venta) | ✅ |
| C3 Desafíos y soluciones | Sección 5 de este documento | Este documento | ✅ Redactado; revisen que reflejen lo que vivió cada uno |

## 2. Guion de la demostración (unos 8 minutos)

**Antes de empezar (10 minutos antes):**

1. Abre <https://tecnifix-api.onrender.com/health>. El plan gratuito suspende el servicio y la primera respuesta tarda.
2. Entra una vez con cada rol y deja las pestañas listas. **Cinco contraseñas incorrectas bloquean la cuenta 15 minutos.**
3. Ten a mano proveedor, cliente y una compra ya registrados, para no improvisar altas ante el docente.

**Recorrido:**

| # | Rol | Qué se hace | Qué se ve | Qué se explica |
|---|---|---|---|---|
| 1 | Cliente (sin sesión) | Portada → catálogo → filtrar por categoría → buscar → abrir una ficha | 25 productos con foto, precio y stock leídos de la base | La tienda consulta `/tienda/*`, rutas públicas que **no** devuelven `precio_compra` |
| 2 | Cliente | Agregar al carrito y **reservar** con datos ficticios (DNI de 8 dígitos, celular de 9 que empiece con 9) | «Pedido reservado: R-000…» (código de la reserva) | La reserva valida stock (409 si no alcanza) y **no lo descuenta**; el pago es al recoger |
| 3 | Administrador | Iniciar sesión → **Reservas**, buscar por el código y pulsar **Atender** | La reserva recién hecha pasa a «Atendida» y la persona aparece en **Clientes** | Admin y vendedor ven `/reservas`; el almacenero no. Atender crea el cliente (o reutiliza el del mismo documento); cancelar no. La venta y el descuento de stock se hacen en la caja de la tienda física |
| 4 | Almacenero | **Compras** → nueva compra a un proveedor | El stock del producto sube | La compra suma stock y deja una fila de entrada en el kardex, todo en una transacción |
| 5 | Vendedor | **Caja** → cliente → productos → pago simulado → boleta | Comprobante con serie y IGV | Venta, pago y descuento de stock van en **una sola transacción**: si algo falla, no queda nada a medias |
| 6 | Administrador | **Ventas** → anular con motivo | El stock vuelve | Solo el admin anula; la anulación devuelve las existencias |
| 7 | Administrador | **Dashboard** y **Reportes** | Totales y productos más vendidos | Los reportes salen de las mismas tablas, sin duplicar datos |
| 8 | Cualquiera | Intentar algo no permitido (vendedor en Usuarios, almacenero en Reportes) | 403 | Los permisos se comprueban en el servidor, no solo en el menú |

**Dos precauciones:** cada reserva de ensayo deja una fila en `reservas` y no hay ruta para borrarla, así que ensáyala una sola vez; y si la atiendes, deja un cliente con ese DNI (se puede eliminar desde **Clientes**).
Y los 20 productos `TFX-*` tienen el stock cargado directo, **sin kardex**: para mostrar el kardex, haz la compra del paso 4 con uno de ellos.

## 3. Cómo explicar el flujo cliente-servidor (C2)

1. El navegador carga el frontend desde **Vercel** (Next.js).
2. Ese frontend llama por **HTTPS y JSON** a la API en **Render** (Express). El panel envía un **token JWT** en la cabecera.
3. En Express la petición pasa por los middlewares (CORS, límite de peticiones, JWT, rol, validación con zod) y luego por
   **ruta → controlador → servicio → repositorio**.
4. El repositorio consulta **PostgreSQL** con la librería `pg`, por la red interna de Render.
5. La respuesta sube por las mismas capas y vuelve al navegador.

Una frase para el docente: *«El frontend nunca toca la base; solo habla con la API, y la API es la única que valida y escribe.»*

## 4. Por qué una base relacional (B3)

- Una venta toca **cuatro tablas a la vez**: `ventas`, `venta_detalle`, `pagos` y `movimientos_inventario`, y además descuenta
  `productos.stock`. PostgreSQL permite hacerlo en **una transacción**: o se guarda todo o nada.
- Las restricciones evitan datos inválidos: el stock no baja de 0 (`CHECK`), el SKU y el documento son únicos, los precios
  son positivos.
- Los reportes (más vendidos, ventas por vendedor) son consultas con `JOIN` sobre datos ya normalizados.

## 5. Desafíos y soluciones (C3)

Todos salieron del trabajo real del proyecto.

| Desafío | Qué pasó | Cómo se resolvió |
|---|---|---|
| **Cuatro personas con migraciones** | Cada integrante tiene su base local; sin la migración `006` las pantallas de productos fallaban | Tabla `schema_migrations`, `npm run db:setup` y el aviso en el README: después de cada `git pull`, migrar |
| **Datos de prueba en producción** | El seed crea tres usuarios con una contraseña escrita en el repositorio | `SEED_DEMO=false` en Render y primer administrador creado con `ADMIN_*` |
| **Secreto débil** | Un `JWT_SECRET` de ejemplo en la nube sería un hueco de seguridad | El servidor **no arranca** con un secreto débil o de ejemplo |
| **Pasar de local a la nube** | La API esperaba variables sueltas de la base | `DATABASE_URL` con SSL, `TRUST_PROXY=1` para que el límite por IP vea la IP real, `/health` y `render.yaml` |
| **CORS** | La API publicada solo acepta el origen de Vercel, así que `localhost` no puede llamarla | `CORS_ORIGIN` configurable; para probar en local se agrega `http://localhost:3000` |
| **Variables de Next.js** | `NEXT_PUBLIC_*` se fijan al compilar: cambiarlas no tiene efecto sin redesplegar | Se documentó y se redespliega en Vercel tras cada cambio |
| **Tildes en categorías** | Con la base en `LC_CTYPE=C`, `LOWER('Revisión')` y `LOWER('REVISIÓN')` no coinciden | Crear la base de producción en UTF-8; el catálogo de demo compara con `LOWER` |
| **Trabajo duplicado en la tienda** | Dos personas conectaron la tienda a la API a la vez y chocaron 15 archivos | Se conservó la versión de Gabriel y la propia se guardó en una rama de respaldo (`rebase`) |
| **Datos de demostración coherentes** | Cargar productos con stock directo no deja kardex | Los precios de compra y el stock del catálogo de demo son de ejemplo; para un kardex real se registra una compra |
| **Red bloqueada al cargar la base** | `ETIMEDOUT` al conectar desde la red de la universidad al puerto 5432 | Otra red, y la carga se hace con un script de Node en una transacción, repetible sin duplicar |
| **Sesiones de usuarios desactivados** | Un JWT sigue válido mientras no caduque | Sesiones revocables: se cortan al desactivar al usuario o cambiarle el rol |

## 6. Lo que aún no se puede afirmar

- Que **los tres roles inician sesión** en la versión publicada: el administrador existe, pero falta probarlos.
- Que **el flujo completo** (compra → venta → anulación → reportes → reserva) funciona en la URL pública: se verificó en local.
- La **fecha de caducidad** de la base gratuita de Render.
- Fotos con **Icecat** para `ICE-001` a `ICE-005` (hoy usan una imagen genérica) y el contenido real de promociones,
  reseñas, chat y boletín (hoy son espacios fijos de la tienda).

Si el docente pregunta por algo de esta lista, dilo tal cual: es mejor que afirmar algo no comprobado.
