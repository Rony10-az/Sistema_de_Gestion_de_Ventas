# Pendientes para el backend

**Para:** Rony, Jerónimo y la pareja de ventas en backend · **De:** equipo frontend (Oscar, Gabriel y la pareja de ventas en frontend) · **Actualizado:** 30 de noviembre de 2026

Aquí el frontend anota lo que necesita del backend para conectar sus pantallas. El estado de cada punto se revisó contra el
código del backend el 30/11.

Cómo se usa este archivo:
- Lo edita el equipo frontend (Oscar lo mantiene). El backend responde en Discord o en su `tecnifix-backend/equipo-backend/README.md`.
- Las notas de trabajo de cada uno van en la carpeta `notas/` de la raíz, que está en el `.gitignore` y no se sube.
- Cada pedido nuevo dice si **rompe algo** de lo que ya existe. La idea es que todo se agregue sin cambiar lo que ya funciona.

## Lo que sigue abierto

| Tema | Quién | Estado |
|---|---|---|
| Conectar la tienda al catálogo (`/tienda`) | Frontend | La tienda usa `mocks/tienda.mock.js` |
| Enviar las reservas desde la tienda (`POST /tienda/reservas`) | Frontend | Falta el formulario de nombre, documento y teléfono; hoy la reserva es simulada |
| Quitar `register` de `services/auth.service.js` | Frontend | `POST /auth/register` ya no existe |
| CORS con la URL de Vercel | Backend | Depende de publicar el backend |
| Identificadores y fotos de productos | Jerónimo y Oscar | Proponer campos opcionales y aditivos para GTIN o marca y código de fabricante, e imagen autorizada. Se necesitan cinco referencias identificadas para validar la cobertura de Icecat en el inventario. [Prueba de Gabriel](../tecnifix-frontend/equipo-frontend/informe-gabriel.md#piloto-de-open-icecat) |
| Ver las reservas en el panel y cambiar su estado | Por decidir | Existe la lista (`GET /reservas`); no hay pantalla ni ruta para cambiar el estado |
| Publicar la API y PostgreSQL | Rony y Jerónimo | Confirmar el entorno, migrar hasta la 005 y compartir la URL pública para conectar la demo |
| Boletín, chat y reseñas | Oscar y backend | Definir si tendrán servicio o un destino público real |
| Comparación de nombres de categorías con tildes | Jerónimo | Verificar la configuración regional de PostgreSQL en el despliegue. Con `LC_CTYPE=C`, `LOWER('Revisión')` y `LOWER('REVISIÓN')` no resultaron iguales en la base local. |

---

## 1. Tienda pública · backend listo, falta conectar

**Guía paso a paso:** [conectar la tienda](../tecnifix-frontend/equipo-frontend/conectar-tienda.md).

La tienda (`/`, `/catalogo`, `/catalogo/[slug]`) ya puede leer productos y enviar reservas **sin sesión**.
Cuerpos, respuestas y errores: [catálogo](API.md#tienda-catálogo-público) y [reservas](API.md#reservar-un-pedido).

| Ruta (sin sesión) | Hace |
|---|---|
| `GET /tienda/categorias` | Lista de categorías |
| `GET /tienda/productos?buscar=&categoria=&pagina=&limite=` | Productos activos, sin `precio_compra` |
| `GET /tienda/productos/:id` | Un producto |
| `POST /tienda/reservas` | Guarda la reserva con `nombre`, `documento`, `telefono` e `items` |

- La reserva valida el stock (409 si no alcanza) y **no lo descuenta**: se descuenta cuando se cobra como venta.
- Admite 10 envíos por IP cada 15 minutos (429).
- `GET /reservas` (admin y vendedor) lista las reservas.
- Sin las columnas opcionales, la tienda usa el `id` en la URL y una imagen genérica por categoría.

Verificación local del 30/11. Se comprobó que la API pública devuelve el catálogo, registra una reserva consultable
por el administrador y mantiene el stock. La conexión con la interfaz pública se documenta en el
[informe de Gabriel](../tecnifix-frontend/equipo-frontend/informe-gabriel.md).

## 2. CORS para el despliegue · pendiente

El frontend está en **https://tecnifix-frontend.vercel.app**. Cuando el backend esté en línea, agregar esa URL a
`CORS_ORIGIN` (además de `http://localhost:3000`; admite varias separadas por coma) y pasarnos la URL del backend para
ponerla en `NEXT_PUBLIC_API_URL`.

---

## Resueltos

| Tema | Cómo quedó |
|---|---|
| 11 tablas del modelo | Migración `002_modelo_tecnifix.sql`. El frontend ya usa `precio_venta`, `sku` y `activo` |
| Motivo del ajuste de stock | Columna `motivo` en `movimientos_inventario` y `POST /inventario/ajustes` (solo admin) |
| Contrato de inventario | `docs/API.md`: categorías, proveedores, productos, kardex, compras y ajustes |
| Listados paginados de inventario | `{ data, total, pagina, limite }` con `buscar`, `pagina` y `limite` |
| Permisos por rol | `verificarRol` en cada ruta; el almacenero recibe productos sin precios |
| Login | 401 con clave incorrecta o cuenta desactivada, 423 con cuenta bloqueada y 429 por demasiados intentos |
| Contrato de auth, usuarios, clientes, ventas, pagos y reportes | Documentado en [`API.md`](API.md) |
| Orden de la caja | `/pagos/simular` solo aprueba o rechaza; `POST /ventas` guarda venta y pago juntos; sin stock responde 409 |
| Anulación de ventas | `PATCH /ventas/:id/anular`, solo admin, con `motivo` opcional; devuelve el stock |
| Usuarios (solo admin) | `GET` y `POST /usuarios`, `PUT /usuarios/:id` y `PATCH /usuarios/:id/desbloquear`; un admin no puede desactivarse ni cambiar su rol |
| Dashboard y reportes | `GET /reportes/resumen` (admin y vendedor) y `GET /reportes/productos-mas-vendidos` (admin). Reemplazan a las rutas propuestas `/reportes/ventas` y `/reportes/top-productos`; el almacenero no accede a reportes |
| Catálogo público de la tienda | `/tienda/categorias`, `/tienda/productos` y `/tienda/productos/:id` |
| Reservas de la tienda | Tablas `reservas` y `reserva_detalle`, `POST /tienda/reservas` y `GET /reservas` (30/11) |
| Errores inesperados | 500 con `{ "error": "Error interno" }` |
