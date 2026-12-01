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

| Prioridad | Tarea | Cómo | Listo cuando |
|---|---|---|---|
| 🔴 | Conexión a la base en la nube | `DATABASE_URL` y SSL en `config/env.js`, `config/database.js` y `database/cli.js` | `npm run db:setup` crea las tablas en la nube, hasta la `006` |
| 🔴 | Crear la base en UTF-8 | Con `LC_CTYPE=C` no se reconocen como iguales nombres con tildes en distinta mayúscula | La base publicada usa una configuración UTF-8 |
| 🔴 | No cargar datos de prueba en producción | Hoy el `Dockerfile` ejecuta `seed` al arrancar: usuarios con contraseña del repositorio y productos de prueba | En producción no existen `*@tecnifix.pe` |
| 🔴 | Crear el primer administrador sin datos de prueba | Un comando en `database/cli.js` que tome los datos de variables de entorno | Se puede entrar tras desplegar |
| 🔴 | Rechazar el `JWT_SECRET` de ejemplo y usar uno nuevo | Comprobarlo en `env.validar()` | El servidor no arranca con el valor de ejemplo |
| 🔴 | CORS con el frontend publicado | Agregar `https://tecnifix-frontend.vercel.app` a `CORS_ORIGIN` | El frontend publicado puede llamar a la API |
| 🔴 | Confiar en el proxy del proveedor | `app.set('trust proxy', 1)` en producción | Los límites de login y reservas cuentan la IP real |
| 🔴 | Compartir la URL HTTPS con frontend | Va en `NEXT_PUBLIC_API_URL` | La demo consulta la API publicada |
| 🟡 | Ruta `/health` | Responde 200 sin sesión y comprueba la base | El proveedor la usa para saber si está viva |

Responsables, según el README principal: Rony y Jerónimo.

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
