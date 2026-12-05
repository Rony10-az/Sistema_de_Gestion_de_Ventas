# TecniFix · Tareas pendientes del backend

Actualizado al 5 de diciembre de 2026. Solo backend.

**Resumen:** los módulos están programados y **la API y la base ya están publicadas en Render**
(`https://tecnifix-api.onrender.com`). Lo que queda es probar los tres roles, cargar datos
coherentes desde el panel, repetir el flujo en la URL pública y cerrar los avisos de seguridad.

Prioridad: 🔴 necesario para entregar · 🟡 conviene hacerlo · ⚪ opcional.

## 1. Decisión previa · resuelta

La rúbrica pide backend y base en la nube. Se publicaron en Render (decisión del equipo; el plan
original hablaba de Supabase, ver [arquitectura](../../docs/ARQUITECTURA_Y_DESPLIEGUE.md#5-decisiones-que-cambiaron-respecto-al-plan)).

## 2. Publicar la API y PostgreSQL

**Hecho:** base y servicio creados con `render.yaml`, `/health` responde `ok`, migraciones `001` a `006`
aplicadas, primer administrador creado con `ADMIN_*`, CORS para Vercel y Vercel apuntando a la API.
La base tiene **25 productos y 7 categorías** (5 `ICE-*` y 20 `TFX-*` de
[`catalogo_demo.sql`](../src/database/datos-demo/catalogo_demo.sql)). Pasos en
[`docs/DESPLIEGUE.md`](../../docs/DESPLIEGUE.md).

| Prioridad | Tarea | Responsable | Listo cuando |
|---|---|---|---|
| ⚪ | Borrar `ADMIN_PASSWORD` del panel de Render | Rony | Decisión del equipo: se deja, es una contraseña de prueba en un equipo personal. Borrarla si el repositorio o el panel se comparten |
| 🔴 | Rotar la contraseña de la base de Render (se compartió en el chat) y actualizar `DATABASE_URL` | Rony | La API sigue respondiendo con la nueva |
| 🟡 | Anotar la fecha de caducidad de la base gratuita | Rony | Fecha visible para el equipo, con plan B |

## 3. Pruebas

| Prioridad | Tarea | Responsable | Listo cuando |
|---|---|---|---|
| 🔴 | Probar el login de admin, vendedor y almacenero en Vercel | Rony | Cada rol entra y ve solo lo suyo |
| 🔴 | Cargar proveedor, cliente, compra y venta desde el panel | Equipo | Reportes y kardex tienen datos coherentes (el stock de `TFX-*` se cargó sin kardex) |
| 🔴 | Repetir el flujo completo contra la API publicada | Todos | Compra, venta, anulación, reportes y una reserva sin errores |
| 🟡 | Ejecutar la colección completa dentro de Bruno | Cada responsable, sus carpetas | Todas las peticiones en verde |

## 4. Mejoras opcionales

| Prioridad | Tarea | Notas |
|---|---|---|
| ⚪ | Cambiar el estado de una reserva | Existe `GET /reservas`; no hay ruta para atenderla o anularla ni pantalla. Falta decidirlo con frontend |
| ⚪ | Columna `slug` en productos | La tienda usa el `id` |
| ⚪ | Quitar `middlewares/validate.middleware.js` y `utils/response.util.js` | Ningún archivo de `src/` los usa |
| ⚪ | Unificar la función `validarCon` | Está repetida en varios validators. Hacerlo en un solo cambio y avisar antes |
| ⚪ | Revisar `npm audit` | Hay avisos de severidad moderada |

Si queda poco tiempo, deja las dos limpiezas para después de la entrega.

## 5. Documentación y avisos

| Prioridad | Tarea | Responsable | Listo cuando |
|---|---|---|---|
| ✅ | Actualizar los diagramas de `docs/` (arquitectura, capas y modelo E-R) | Rony | Hecho el 5/12: muestran TecniFix, los tres roles y las 14 tablas |
| 🟡 | Pedir a frontend que quite `register()` de `services/auth.service.js` | Rony | La función ya no existe |

## 6. Para la presentación

- [ ] Explicar el recorrido de una venta: rutas → middlewares → controller → service →
      repository → PostgreSQL
- [ ] Justificar la base relacional con la transacción de venta (stock, pago y kardex)
- [ ] Mostrar roles, bloqueo de cuenta y variables de entorno
- [ ] Anotar desafíos reales: migraciones compartidas, sesiones revocables y trabajo en `main`
- [ ] Ensayar la demo. Ojo: 5 contraseñas incorrectas bloquean la cuenta 15 minutos

## Cómo trabajar cada tarea

1. `git pull --rebase origin main` y, si hay migraciones nuevas, `npm run db:setup`
2. Programar con sus pruebas y, si cambia una ruta, actualizar `docs/API.md`
3. `npm test`
4. Commit, `git pull --rebase origin main` y push
5. Marcar aquí la tarea como hecha

Detalle de lo ya hecho en [la guía del backend](README.md).
