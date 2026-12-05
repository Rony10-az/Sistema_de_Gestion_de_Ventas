# Informe de Gabriel · 5 de diciembre de 2026

## Actualización para la presentación

- Apliqué las seis migraciones en una base PostgreSQL de ensayo y verifiqué las cinco referencias `ICE-001` a
  `ICE-005`. En el panel se pueden crear y editar la marca, el código de fabricante, el GTIN y la URL de la foto.
- Con `NEXT_PUBLIC_USE_MOCKS=false`, la portada, el catálogo, las fichas, el buscador, el pie y el carrito leen la API
  de TecniFix. A 1440 y 390 px se probó la reserva desde el navegador, la conservación del carrito después de recargar
  y la consulta del pedido en el panel. Verifiqué que la reserva se guarda sin descontar stock.
- La guía original y los resultados del 30/11 se conservan más abajo como registro. El procedimiento de ensayo
  actualizado está en [Conectar la tienda](conectar-tienda.md).

| Vista con la API local | Rendimiento móvil / PC | Accesibilidad móvil / PC |
|---|---:|---:|
| Portada | 78 / 99 | 100 / 100 |
| Catálogo | 79 / 80 | 100 / 100 |
| Reservas del panel | 99 / 100 | 100 / 100 |

Medición local con Lighthouse sobre la versión compilada. Los resultados dependen del dispositivo y las condiciones de
red. Falta la prueba de usabilidad con una persona ajena al desarrollo y repetir el flujo contra la API pública.

El modo de demostración conserva el contenido original. En modo API, la tienda mantiene espacios para promociones,
opiniones, contacto, ayuda y boletín con mensajes de disponibilidad hasta que el equipo publique sus fuentes reales.
Icecat se probó con la cuenta pública de demostración. La integración de la cuenta del proyecto y la carga de imágenes
autorizadas siguen pendientes.

## Registro del 30 de noviembre

## Ya está

- Revisé los 18 commits que llegaron después del trabajo de marca. Incluyen reportes, dashboard, usuarios, anulación y reservas, además de la documentación de la conexión de tienda.
- Rediseñé dashboard por rol, reportes, usuarios, caja, historial, comprobante, clientes y ficha del cliente. Los listados de uso operativo se adaptan a tarjetas en pantalla estrecha.
- Probé la aplicación con Express y una base PostgreSQL local que aplica las cinco migraciones. En escritorio y a 390 px, el administrador creó, editó y desbloqueó una cuenta y el nuevo usuario inició sesión. El almacenero registró una compra, el vendedor emitió un comprobante desde caja y el administrador anuló la operación. Comprobé existencias e historial.
- Comprobé altas y ediciones de inventario, compras de dos líneas, ajustes y kardex. Las páginas 403, 404, 405, 406 y 500 mostraron su estado y el flujo de error 500 permitió volver a cargar la pantalla.
- Verifiqué directamente que el catálogo público y las reservas funcionan en la API. La reserva se guarda y el administrador puede consultarla. El stock se mantiene.
- Validé lint y la compilación de producción. El [anexo de presentación](anexo-presentacion-gabriel.md) contiene el flujo cliente-servidor, el modelo relacional actualizado y el guion de la demo.

## Queda (empezado, sin terminar)

- El avance de catálogo, ficha y reservas quedó en la rama local `gabriel/tienda-api`. Falta retomar la conexión de la tienda y completar sus pruebas con Oscar. La tienda de `main` conserva el diseño y las secciones actuales.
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
| Acordar datos públicos para fotos, marcas y enlaces estables. Para Icecat, hacen falta el GTIN o la marca y el código de fabricante de cada producto. | Catálogo y ficha | Jerónimo · Oscar |
| Acordar si el personal podrá marcar las reservas como atendidas o canceladas | Gestión de reservas | Jerónimo · Oscar |
| Decidir el destino o servicio de boletín, chat y reseñas | Tienda pública | Oscar · backend |
| Verificar la comparación de categorías con tildes en la configuración regional del despliegue. La base local con `LC_CTYPE=C` distingue `Revisión` de `REVISIÓN` al usar `LOWER()`. | Categorías | Jerónimo |

## Piloto de Open Icecat

El 30/11 se consultó la API Product JSON de Icecat en español con la cuenta pública de demostración. Se solicitaron
identificación, imagen principal, galería y especificaciones. Las cinco referencias de fabricantes son ejemplos de
periféricos y almacenamiento para medir la respuesta de Icecat.

| Producto de referencia | Código consultado | HTTP | Imágenes en la galería | Grupos de especificaciones |
|---|---|---:|---:|---:|
| Logitech K120 | `920-002479` | 200 | 9 | 9 |
| Logitech M185 | `910-002238` | 200 | 16 | 11 |
| Dell P2422H | `210-AZYX` | 200 | 6 | 16 |
| Kingston A400 480 GB | `SA400S37/480G` | 200 | 8 | 8 |
| Samsung 970 EVO Plus 500 GB | `MZ-V7S500BW` | 200 | 8 | 7 |

Se verificó también que el Dell G5 de la documentación responde mediante Icecat ID, GTIN y marca con código de
fabricante. Una solicitud sin identificador devolvió HTTP 400. El piloto verificó los campos del JSON. La adquisición y
publicación de las imágenes requiere la configuración de la cuenta del proyecto.

El seed del repositorio contiene tres referencias genéricas (`TEC-001`, `MOU-001` y `MON-001`) sin marca, modelo ni
GTIN. La API pública actual tampoco expone esos identificadores. Para medir cobertura del inventario se necesita un
listado de productos con SKU interno y GTIN, o bien marca y código de fabricante. Ninguna referencia de la prueba se
asignó a esos SKU.

- Probar primero cinco productos identificados del inventario. En caso de coincidencias, acordar los campos de la ficha y dónde alojar las imágenes. [Manual de Icecat](https://iceclog.com/manual-for-icecat-json-product-requests/)
- Acordar con Oscar contenido de portada, promociones, preguntas frecuentes y contacto. Para chat y boletín, configurar el canal de Chatwoot y la lista de Brevo si el equipo elige esos servicios. Para reseñas de productos, definir quién publica y cómo vincularlas a una compra.
- Usar la API de TecniFix como fuente de precios, existencias, reservas y descuentos que afecten a caja. Las fuentes externas pueden aportar fichas y contenido editorial.

### Qué falta para cerrar la guía

| Sección | Estado después del piloto |
|---|---|
| 1. Presentación | El anexo y el flujo local están preparados. Vercel respondió HTTP 200. Falta validar el despliegue público con la API y PostgreSQL y ensayar con los expositores. |
| 2. API real | El panel y la API de catálogo y reservas están verificados en local. Falta conectar la interfaz pública completa, cargar contenido real y comprobar la demo desplegada. |
| 3. Ocho rediseños | Terminados y verificados en el panel. |
| 4. UX/UI | El panel tiene revisión automatizada. Quedan los hallazgos de tienda y la sesión con alguien ajeno al desarrollo. |
| 5. Pruebas | Pasaron lint, build y el recorrido del panel. Queda repetir integración, accesibilidad y Lighthouse con la tienda conectada, y completar la prueba de usabilidad. |
| 6. Informe y pendientes | El informe, el README y las dependencias del backend están documentados. El cierre se actualiza después de las pruebas de tienda. |
