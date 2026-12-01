# TecniFix · Cómo publicar la API y la base

El código está preparado y simulado en local. **Todavía no se ha publicado ni probado en
ningún proveedor.** Las cuentas y las claves las crea cada responsable en el panel del
proveedor: nunca van en el repositorio ni en el chat.

## Opción recomendada: Render

1. Entra a Render con tu cuenta y conecta el repositorio de GitHub.
2. Elige **New → Blueprint** y selecciona el repositorio. Lee `render.yaml` y crea la
   base `tecnifix-db` y el servicio `tecnifix-api`.
3. Escribe cuando lo pida: `ADMIN_NOMBRE`, `ADMIN_EMAIL` y `ADMIN_PASSWORD`
   (12 caracteres o más, distinta de las de prueba).
4. Espera el despliegue y abre `https://<tu-servicio>.onrender.com/health`.
   Debe responder `{"estado":"ok"}`.
5. En Vercel, pon `NEXT_PUBLIC_API_URL` con esa URL, `NEXT_PUBLIC_USE_MOCKS=false`, y
   vuelve a desplegar el frontend.
6. Entra al panel con el administrador y crea las cuentas del personal en **Usuarios**.
7. Cuando entres, borra `ADMIN_PASSWORD` del panel de Render.

Revisa en Render los límites del plan gratuito: el servicio se suspende sin uso (abre la
URL unos minutos antes de la demo) y la base gratuita tiene fecha de caducidad.

## Variables

| Variable | Para qué | En producción |
|---|---|---|
| `DATABASE_URL` | Conexión a PostgreSQL | La entrega el proveedor |
| `DB_SSL`, `DB_SSL_CA` | Cifrado de la conexión | `DB_SSL=true` si el proveedor lo exige; en la red interna de Render no hace falta |
| `JWT_SECRET` | Firma de sesiones | Aleatorio, 32 caracteres o más |
| `CORS_ORIGIN` | Frontend permitido | URL de Vercel, sin barra final |
| `TRUST_PROXY` | IP real para los límites | `1` |
| `SEED_DEMO` | Datos de prueba | `false` |
| `ADMIN_*` | Primer administrador | Solo para el primer arranque |

## Qué hace el backend al arrancar

`migrate` → `seed` (se omite en producción) → `admin` (solo si no hay ninguno) → API.

Con otro proveedor sirve el mismo `Dockerfile` y las mismas variables. La base debe estar
en UTF-8.

## Antes de la demo

- Producción empieza **vacía**: registra categorías, proveedores, productos y una compra
  desde el panel.
- Comprueba compra → venta → anulación → reportes contra la URL publicada.
