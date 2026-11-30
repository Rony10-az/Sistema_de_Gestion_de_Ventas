# Informe de Gabriel · 30 de noviembre de 2026

## Ya está

- Revisé los 18 commits que llegaron después del trabajo de marca. Incluyen reportes, dashboard, usuarios, anulación y reservas, además de la documentación de la conexión de tienda.
- Rediseñé dashboard por rol, reportes, usuarios, caja, historial, comprobante, clientes y ficha del cliente. Los listados de uso operativo se adaptan a tarjetas en pantalla estrecha.
- Probé la aplicación con Express y una base PostgreSQL local que aplica las cinco migraciones. En escritorio y a 390 px, el administrador creó, editó y desbloqueó una cuenta y el nuevo usuario inició sesión. El almacenero registró una compra, el vendedor emitió un comprobante desde caja y el administrador anuló la operación. Comprobé existencias e historial.
- Comprobé altas y ediciones de inventario, compras de dos líneas, ajustes y kardex. Las páginas 403, 404, 405, 406 y 500 mostraron su estado y el flujo de error 500 permitió volver a cargar la pantalla.
- Verifiqué directamente que el catálogo público y las reservas funcionan en la API. La reserva se guarda y el administrador puede consultarla. El stock se mantiene.
- Validé lint y la compilación de producción. El [anexo de presentación](anexo-presentacion-gabriel.md) contiene el flujo cliente-servidor, el modelo relacional actualizado y el guion de la demo.

## Queda (empezado, sin terminar)

- La integración de catálogo, ficha, buscador y reservas en la interfaz pública está a la espera del aviso a Oscar indicado en la guía. La interfaz pública sigue usando datos de prueba. El informe registra por separado la comprobación directa de la API.
- La revisión de UX/UI de todo el frontend requiere completar los hallazgos de la tienda y la verificación con una persona ajena al desarrollo. Las pruebas de navegador de este informe son automatizadas.
- La publicación de los commits queda pendiente de la confirmación de Gabriel.

## Falta

- Repetir la demo con los expositores y realizar la prueba de usabilidad con una persona que no haya programado el sistema.
- Publicar el backend y PostgreSQL para conectar la demo de Vercel. Tras verificar la demo con la API pública, coordinar la retirada de datos de prueba y del registro de usuarios antiguo en el frontend.

## Requisitos de la presentación

| Punto (A.1 a C.3) | Estado | Observación |
|---|---|---|
| A.1 | Parcial | La demo de Vercel respondió HTTP 200. Quedan pendientes la API y la base pública. |
| A.2 | Verificado en local | Se probaron login, alta, edición, desbloqueo y permisos con administrador, vendedor y almacenero. |
| A.3 | Verificado en el árbol de Git | Se versionan tres archivos `.env.example`. Las configuraciones locales y sus secretos quedan fuera del commit. |
| B.1 | Revisado y actualizado en el anexo | La imagen anterior tiene 11 tablas. PostgreSQL registra 14 tablas de negocio con series y reservas. El anexo incluye el esquema actualizado. |
| B.2 | Revisado | El diagrama existente refleja la comunicación básica. El anexo añade rutas públicas, permisos y persistencia, y distingue el despliegue propuesto. |
| B.3 | Revisado | El plan técnico y el anexo explican las claves foráneas y las transacciones de PostgreSQL. |
| C.1 | Verificado en local | Compra, venta, comprobante y anulación pasaron en PC y a 390 px. Queda el ensayo con los expositores. |
| C.2 | Preparado | El anexo explica login, cabecera de autorización, Express y PostgreSQL. |
| C.3 | Preparado | El anexo recoge doble cobro, inventario, adaptación a móviles y despliegue. |
| Idea a | Verificado en el panel | Productos, clientes, ventas y reportes consumen la API real en los recorridos evaluados. |
| Opcional | Implementado | La caja usa el simulador del backend y el dashboard y los reportes presentan gráficos. |

## Resultados de las pruebas

Lighthouse 13 se ejecutó contra la compilación de producción en Chromium, con sesión conservada para el panel. Se
usaron los perfiles móvil y PC. «Sin medición» indica que la pantalla quedó fuera de las siete vistas prioritarias de
rendimiento.

| Pantalla | Funciona con la API real | UX/UI | Rendimiento celular | Rendimiento PC | Bien o mal | Observación |
|---|---|---|---:|---:|---|---|
| Portada | Pendiente en la interfaz | A11y 97/100 | 61 | 98 | Se puede mejorar | Lighthouse móvil señala un atributo ARIA. La portada aún lee datos de prueba. |
| Catálogo | Pendiente en la interfaz | A11y 98/98 | 71 | 99 | Se puede mejorar | Revisar el orden de encabezados. Catálogo, ficha y reserva pasan mediante peticiones directas de API. |
| Login | Sí | A11y 100/100 | 99 | 100 | Bien | Login real, error de clave y acceso con cuenta nueva. |
| Dashboard | Sí | A11y 100/100 | 87–93 | 100 | Se puede mejorar en móvil | Tras ajustar el contraste, la accesibilidad subió de 96 a 100 en ambos perfiles. El rendimiento móvil fue 87 en la segunda medición. |
| Productos | Sí | A11y 100/100 | 99 | 100 | Bien | Stock de PostgreSQL verificado después de compra, venta y anulación. |
| Caja | Sí | A11y 100/100 | 99 | 100 | Bien | La caja registra una venta con comprobante mediante el simulador de pagos del backend. |
| Reportes | Sí | A11y 100/100 | 97 | 100 | Bien | Filtros, métricas y datos de ventas accesibles desde el panel. |
| Usuarios | Sí | Listado adaptable y acciones visibles | — | — | Funcional | Alta, edición, desbloqueo y login con la cuenta creada. |
| Clientes y ficha | Sí | Tarjetas en 390 px | — | — | Funcional | Alta, ficha e historial con enlace al comprobante. |
| Historial y comprobante | Sí | Tarjetas en 390 px | — | — | Funcional | Búsqueda, SKU, total y anulación con motivo. |
| Categorías y proveedores | Sí | Altas y validación de duplicados | — | — | Funcional | Se verificó la edición de proveedores. Queda revisar el comportamiento de tildes en el entorno de despliegue. |
| Compras | Sí | Flujo revisado en 390 px | — | — | Funcional | Registro y detalle. La compra aumenta el stock. |
| Ficha de tienda, buscador y carrito | Pendiente en la interfaz | Revisión pendiente de integración | — | — | Pendiente | La tienda conserva el modo de prueba hasta completar la conexión. |

A 390 px, axe no detectó infracciones en sus reglas automáticas WCAG 2.0 A/AA y 2.1 AA en once rutas de login,
errores y panel, probadas con la preferencia de movimiento reducido. Ninguna de esas rutas superó el ancho del
dispositivo.

A11y se indica en orden móvil/PC. El alcance automatizado no sustituye la prueba de usabilidad con personas ni una
auditoría de accesibilidad manual completa.

## Pendientes e ideas para el backend (Rony y Jerónimo)

| Qué falta o qué propones | Pantalla que lo necesita | Para quién |
|---|---|---|
| Desplegar la API y PostgreSQL, aplicar la migración 005 y configurar CORS para el dominio de Vercel | Toda la demo | Rony · Jerónimo |
| Acordar datos públicos para fotos, marcas y enlaces estables | Catálogo y ficha | Jerónimo · Oscar |
| Acordar si el personal podrá marcar las reservas como atendidas o canceladas | Gestión de reservas | Jerónimo · Oscar |
| Decidir el destino o servicio de boletín, chat y reseñas | Tienda pública | Oscar · backend |
| Verificar la comparación de categorías con tildes en la configuración regional del despliegue. La base local con `LC_CTYPE=C` distingue `Revisión` de `REVISIÓN` al usar `LOWER()`. | Categorías | Jerónimo |
