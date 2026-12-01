# TecniFix · Tareas pendientes del backend

Actualizado al 30 de noviembre de 2026. Solo backend.

**Resumen:** los módulos están programados, incluidas las reservas de la tienda. Según el
README principal, el flujo del panel y las pantallas de inventario ya se probaron con la
API real. Lo que queda es publicar la API y la base, y algunas mejoras opcionales.

Prioridad: 🔴 necesario para entregar · 🟡 conviene hacerlo · ⚪ opcional.

## 1. Decisión previa

| Prioridad | Tarea | Responsable | Listo cuando |
|---|---|---|---|
| 🔴 | Confirmar con el docente si el backend y la base deben estar en la nube. La rúbrica lo pide y hoy son locales | Rony | Hay respuesta; define la sección 2 |

## 2. Publicar la API y PostgreSQL

**El código ya está preparado** (`DATABASE_URL` y SSL, sin datos de prueba en producción,
primer administrador, validación del `JWT_SECRET`, CORS, proxy y `/health`). Pasos en
[`docs/DESPLIEGUE.md`](../../docs/DESPLIEGUE.md).

| Prioridad | Tarea | Responsable | Listo cuando |
|---|---|---|---|
| 🔴 | Crear la base y el servicio en Render con `render.yaml` | Rony y Jerónimo | `/health` responde `ok` |
| 🔴 | Crear el primer administrador con `ADMIN_*` | Rony | Se puede entrar al panel publicado |
| 🔴 | Apuntar Vercel a la API (`NEXT_PUBLIC_API_URL`, sin datos de prueba) | Oscar | La demo consulta la API publicada |

## 3. Pruebas

| Prioridad | Tarea | Responsable | Listo cuando |
|---|---|---|---|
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
| 🟡 | Actualizar los diagramas de `docs/` (arquitectura y capas) | Rony | Muestran TecniFix, los tres roles y todas las tablas |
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
