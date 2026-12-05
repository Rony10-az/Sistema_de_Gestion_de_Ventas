# TecniFix · Cómo publicar la API y la base

**Estado (5 de diciembre de 2026): publicado en Render.** La API es
`https://tecnifix-api.onrender.com` y su PostgreSQL vive en el mismo proveedor; el frontend
está en Vercel. Esta guía sirve para repetir el despliegue o moverlo a otro proveedor. Las
cuentas y las claves las crea cada responsable en el panel del proveedor: nunca van en el
repositorio ni en el chat.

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
- Abre `/health` unos minutos antes: el plan gratuito suspende el servicio y la primera respuesta tarda.

## Cargar datos de demostración en la base publicada

Con `SEED_DEMO=false` la base arranca sin productos. Para mostrar la tienda hay dos scripts
**manuales** (no se aplican solos ni con `db:seed`):

| Archivo | Carga |
|---|---|
| `tecnifix-backend/src/database/seeds/seed_productos_icecat.sql` | 5 productos `ICE-001` a `ICE-005` en la categoría `General` (la categoría debe existir) |
| `tecnifix-backend/src/database/datos-demo/catalogo_demo.sql` | 6 categorías y 20 productos `TFX-101` a `TFX-120`, con foto. Se puede repetir sin duplicar |

Los dos usan el nombre de la categoría y el `sku` como llave, así que repetirlos es seguro.
Para aplicarlos hace falta la **External Database URL** de Render (panel de la base →
Connections) y una red que permita el puerto 5432. Desde PowerShell, en `tecnifix-backend/`:

```powershell
$env:DATABASE_URL = "<External Database URL de Render>"
@'
const fs = require('fs');
const { Client } = require('pg');
(async () => {
  const c = new Client({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
  await c.connect();
  try {
    await c.query('BEGIN');
    await c.query(fs.readFileSync('src/database/datos-demo/catalogo_demo.sql', 'utf8'));
    await c.query('COMMIT');
  } catch (e) { await c.query('ROLLBACK'); throw e; }
  console.log((await c.query('SELECT (SELECT COUNT(*) FROM categorias)::int categorias, (SELECT COUNT(*) FROM productos)::int productos')).rows[0]);
  await c.end();
})().catch((e) => { console.error('ERROR:', e.message); process.exit(1); });
'@ | node -
```

Debe imprimir `categorias: 7, productos: 25`. Los precios de compra y el stock de esos
productos son de ejemplo y **no generan kardex**; para una demo de inventario coherente,
registra una compra desde el panel.

Si la conexión da `ETIMEDOUT`, la red bloquea el puerto 5432 (prueba con otra red). Si da
`password authentication failed`, revisa el usuario y la contraseña de la URL.
