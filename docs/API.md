# TecniFix · Contrato de la API

Qué recibe y qué responde cada ruta del backend. Cada integrante de backend documenta
las suyas.

## Reglas comunes

- Dirección local: `http://localhost:4000`. Las rutas no llevan `/api/`.
- Sesión: cabecera `Authorization: Bearer <token>` (el token lo da `POST /auth/login`).
- Roles: `admin`, `vendedor`, `almacenero`.
- Los números van como número JSON, no como texto (`15.9`, no `"15.90"`).
- Las fechas llegan en formato ISO 8601.

**Listados:** responden `{ "data": [], "total": 0, "pagina": 1, "limite": 10 }` y aceptan
`?pagina=` y `?limite=` (máximo 100). Un valor mal escrito toma el valor por defecto.
`buscar` admite hasta 60 caracteres; si es más largo, se ignora.

**Errores:**

```json
{ "error": "Ya existe un producto con ese SKU" }
```

```json
{ "error": "Datos inválidos", "campos": { "nombre": "El nombre debe tener al menos 3 caracteres" } }
```

| Código | Significado |
|---|---|
| 400 | Datos inválidos |
| 401 | Sin sesión o token vencido |
| 403 | El rol no tiene permiso |
| 404 | No existe |
| 409 | Valor repetido o stock insuficiente |
| 423 | Cuenta bloqueada por intentos fallidos |
| 429 | Demasiados intentos de inicio de sesión o demasiadas reservas desde la misma IP |
| 500 | Fallo inesperado: responde `{ "error": "Error interno" }` |

Una ruta que no existe responde 404 en JSON. En cada petición protegida se comprueba en la
base que el usuario siga activo y se usa su rol actual; si no, responde 401.

## Permisos por rol

Todas las rutas, salvo `/auth/login`, `/health` y las de `/tienda`, exigen sesión. Sin sesión
responden 401 y con un rol no permitido, 403.

| Rutas | Admin | Vendedor | Almacenero |
|---|:-:|:-:|:-:|
| Clientes: `GET`, `POST`, `PUT` | ✓ | ✓ | — |
| Clientes: `DELETE` | ✓ | — | — |
| Ventas: `GET`, `POST` | ✓ todas | ✓ solo las suyas | — |

El vendedor recibe 404 al pedir una venta de otro usuario. Los permisos de inventario
están en la sección siguiente.

En el backend se aplica con `verificarRol`, después de `authMiddleware`.

---

# Inicio de sesión

`POST /auth/login` (sin sesión):

```json
{ "email": "admin@tecnifix.pe", "password": "..." }
```

Responde 200:

```json
{ "token": "...", "usuario": { "id": 1, "nombre": "Rosa Quispe", "email": "admin@tecnifix.pe", "rol": "admin" } }
```

Errores: 400 (falta el correo o la contraseña, con `campos`) y 401 (correo o contraseña
incorrectos, o cuenta desactivada), 423 (cuenta bloqueada 15 minutos tras 5 intentos
fallidos seguidos) y 429 (más de 20 fallos en 15 minutos desde la misma IP). No hay registro público: las cuentas las crea el admin.

---

# Usuarios

Solo `admin`. Cada usuario:

```json
{
  "id": 4,
  "nombre": "Ana Pérez",
  "email": "ana@example.com",
  "rol": "vendedor",
  "activo": true,
  "intentos_fallidos": 0,
  "bloqueado_hasta": null,
  "creado_en": "2026-11-29T15:00:00.000Z"
}
```

La contraseña nunca se devuelve.

| Método | Ruta | Hace |
|---|---|---|
| GET | `/usuarios?buscar=&pagina=&limite=` | Lista paginada; `buscar` usa nombre o correo |
| POST | `/usuarios` | Crea (201) con `nombre`, `email`, `password` y `rol` |
| PUT | `/usuarios/:id` | Edita `nombre` y `rol`; `activo` y `password` solo si se envían |
| PATCH | `/usuarios/:id/desbloquear` | Pone los intentos en 0 y quita el bloqueo |

| Campo | Regla |
|---|---|
| `nombre` | De 3 a 120 caracteres |
| `email` | Formato de correo, único sin distinguir mayúsculas. No se puede editar |
| `password` | Mínimo 8 caracteres |
| `rol` | `admin`, `vendedor` o `almacenero` |
| `activo` | `true` o `false` |

No hay `DELETE`: un usuario se desactiva. Desde ese momento no puede iniciar sesión y las
sesiones que ya tenía dejan de valer.

Errores: 400, 401, 403 (no es admin, o intenta desactivarse o cambiar su propio rol),
404 y 409 (correo repetido).

---

# Tienda (catálogo público)

Sin sesión. El catálogo es de solo lectura, muestra únicamente productos activos y
**nunca** `precio_compra`.

| Método | Ruta | Responde |
|---|---|---|
| GET | `/tienda/categorias` | `[{ "id": 1, "nombre": "General" }]` (arreglo, sin paginar) |
| GET | `/tienda/productos?buscar=&categoria=&pagina=&limite=` | `{ data, total, pagina, limite }`; `buscar` usa nombre o SKU |
| GET | `/tienda/productos/:id` | Un producto |

Cada producto:

```json
{
  "id": 1,
  "sku": "TEC-001",
  "nombre": "Teclado mecánico",
  "descripcion": null,
  "categoria_id": 1,
  "precio_venta": 189.9,
  "stock": 25,
  "stock_minimo": 5,
  "marca": null,
  "codigo_fabricante": null,
  "gtin": null,
  "imagen_url": null
}
```

`descripcion`, `marca`, `codigo_fabricante`, `gtin` e `imagen_url` pueden ser `null`. Errores: 400 (`id` inválido) y 404 (no existe o está
desactivado). La base no tiene `slug`.

## Reservar un pedido

`POST /tienda/reservas` (sin sesión):

```json
{
  "nombre": "Ana Torres",
  "documento": "70123456",
  "telefono": "987654321",
  "items": [{ "producto_id": 1, "cantidad": 2 }]
}
```

| Campo | Regla |
|---|---|
| `nombre` | Obligatorio, de 3 a 150 caracteres |
| `documento` | Obligatorio: DNI (8 dígitos) o RUC (11) |
| `telefono` | Obligatorio, 9 dígitos y empieza con 9 |
| `items` | De 1 a 20 productos, sin repetir; `cantidad` entera de 1 a 100 |

Responde 201, sin repetir los datos personales:

```json
{
  "id": 1,
  "codigo": "R-000001",
  "estado": "pendiente",
  "fecha": "2026-11-30T15:00:00.000Z",
  "items": [{ "producto_id": 1, "nombre": "Teclado mecánico", "cantidad": 2 }]
}
```

Errores: 400 (datos inválidos, o un producto que no existe o está desactivado, en
`items.0.producto_id`), 409 (`Stock insuficiente para <producto>`) y 429 (más de 10
envíos desde la misma IP en 15 minutos; se cambia con `LIMITE_RESERVAS`).

`codigo` es el número que la persona lleva a la tienda (`R-` y el `id` con 6 dígitos). La reserva **no descuenta
stock** ni lo aparta: se descuenta cuando se cobra como venta en la tienda física.

## Lista de reservas

`GET /reservas?buscar=&pagina=&limite=` (admin y vendedor; el almacenero recibe 403).
`buscar` usa nombre, documento o código (`R-000012`). Van de la más reciente a la más antigua:

```json
{
  "data": [
    {
      "id": 1,
      "codigo": "R-000001",
      "nombre": "Ana Torres",
      "documento": "70123456",
      "telefono": "987654321",
      "estado": "pendiente",
      "fecha": "2026-11-30T15:00:00.000Z",
      "cliente_id": null,
      "items": [
        { "producto_id": 1, "sku": "TEC-001", "nombre": "Teclado mecánico", "cantidad": 2, "precio_venta": 189.9 }
      ]
    }
  ],
  "total": 1,
  "pagina": 1,
  "limite": 10
}
```

`precio_venta` es el precio actual del producto. `cliente_id` es `null` hasta que la reserva se atiende.

## Atender o cancelar una reserva

`PATCH /reservas/:id/estado` (admin y vendedor; el almacenero recibe 403):

```json
{ "estado": "atendida" }
```

`estado` es `atendida` o `cancelada`. Solo cambia una reserva **pendiente**; después ya no cambia. Responde 200 con la
reserva y sus `items`. Errores: 400 (`id` o `estado` inválidos), 404 (la reserva no existe) y 409
(`La reserva ya está atendida` o `cancelada`).

Al **atender**, quien reservó queda registrado en Clientes: se busca un cliente con ese `documento` y, si no existe, se crea
(tipo `DNI` con 8 dígitos o `RUC` con 11, con el nombre y el teléfono de la reserva). Un cliente que ya existe no se
modifica. La reserva guarda su `cliente_id`. **Cancelar** no crea ningún cliente.

Cambiar el estado **no mueve el stock**: las existencias se descuentan al cobrar la venta en la caja de la tienda física.
La reserva y la venta no están enlazadas.

---

# Estado del servicio

`GET /health` (sin sesión) responde 200 `{ "estado": "ok" }` si la API alcanza la base, y
503 `{ "estado": "sin base de datos" }` si no.

---

# Inventario

| Método | Ruta | Admin | Vendedor | Almacenero |
|---|---|:-:|:-:|:-:|
| GET | `/categorias` | ✓ | ✓ | ✓ |
| POST, PUT | `/categorias`, `/categorias/:id` | ✓ | — | ✓ |
| GET | `/proveedores` | ✓ | ✓ | ✓ |
| POST, PUT | `/proveedores`, `/proveedores/:id` | ✓ | — | ✓ |
| GET | `/productos`, `/productos/:id` | ✓ | solo activos | ✓ sin precios |
| POST, PUT, DELETE | `/productos`, `/productos/:id` | ✓ | — | ✓ |
| GET | `/productos/:id/movimientos` | ✓ | — | ✓ |
| GET, POST | `/compras`, `/compras/:id` | ✓ | — | ✓ |
| POST | `/inventario/ajustes` | ✓ | — | — |

## Categorías

`GET /categorias?buscar=&pagina=&limite=` busca por nombre. Cada elemento:

```json
{ "id": 1, "nombre": "Cables" }
```

`POST /categorias` (201) y `PUT /categorias/:id` (200) reciben y devuelven la categoría.

| Campo | Regla |
|---|---|
| `nombre` | Obligatorio, de 3 a 60 caracteres, único sin distinguir mayúsculas |

Errores: 400, 401, 403, 404 (al editar), 409 (nombre repetido). No hay `DELETE`.

## Proveedores

`GET /proveedores?buscar=&pagina=&limite=` busca por razón social o RUC. Cada elemento:

```json
{ "id": 1, "ruc": "20123456789", "razon_social": "Distribuidora de prueba", "telefono": "900000000" }
```

`POST /proveedores` (201) y `PUT /proveedores/:id` (200). `PUT` reemplaza los tres campos.

| Campo | Regla |
|---|---|
| `ruc` | Obligatorio, 11 dígitos, empieza con 10 o 20, único |
| `razon_social` | Obligatoria, de 3 a 150 caracteres |
| `telefono` | Opcional, 9 dígitos. Si no se envía queda en `null` |

Errores: 400, 401, 403, 404 (al editar), 409 (RUC repetido). No hay `DELETE`.

## Productos

`GET /productos?buscar=&categoria=&stockBajo=true&pagina=&limite=`

- `buscar`: nombre o SKU.
- `categoria`: id de la categoría.
- `stockBajo=true`: solo productos activos con `stock <= stock_minimo`.

`GET /productos/:id` devuelve un producto:

```json
{
  "id": 1,
  "sku": "TEC-001",
  "nombre": "Teclado mecánico",
  "categoria_id": 1,
  "categoria_nombre": "General",
  "precio_compra": 120,
  "precio_venta": 189.9,
  "stock": 25,
  "stock_minimo": 5,
  "activo": true,
  "marca": null,
  "codigo_fabricante": null,
  "gtin": null,
  "imagen_url": null
}
```

El almacenero **no recibe** `precio_compra` ni `precio_venta`. El vendedor solo ve
productos activos (un producto desactivado le responde 404).

`POST /productos` (201) y `PUT /productos/:id` (200):

| Campo | Regla | Al crear | Al editar |
|---|---|---|---|
| `sku` | Letras, números y guiones, máximo 30, único. Se guarda en mayúsculas | Obligatorio | Obligatorio |
| `nombre` | De 3 a 150 caracteres | Obligatorio | Obligatorio |
| `categoria_id` | Categoría existente | Obligatorio | Obligatorio |
| `stock_minimo` | Entero, 0 o más | Obligatorio | Obligatorio |
| `precio_compra` | 0 o más, hasta dos decimales | Obligatorio | Opcional |
| `precio_venta` | Mayor que 0, hasta dos decimales | Obligatorio | Opcional |
| `activo` | `true` o `false` | — | Opcional |
| `marca` | Hasta 60 caracteres | Opcional | Opcional |
| `codigo_fabricante` | Hasta 60 caracteres | Opcional | Opcional |
| `gtin` | EAN o UPC: 8, 12, 13 o 14 dígitos | Opcional | Opcional |
| `imagen_url` | Dirección `https`, hasta 500 caracteres | Opcional | Opcional |

- En los cuatro últimos, un texto vacío o `null` borra el dato.
- El stock empieza en 0 y no se edita aquí: cambia con compras, ventas y ajustes.
- Al editar, lo opcional que no se envía conserva su valor.
- Solo el admin cambia precios: si el almacenero envía un precio distinto, recibe 403.

`DELETE /productos/:id` (204, sin cuerpo) desactiva el producto; no lo borra. Para
reactivarlo se usa `PUT` con `"activo": true`.

Errores: 400, 401, 403, 404, 409 (SKU repetido).

## Kardex

`GET /productos/:id/movimientos?pagina=&limite=`, del movimiento más reciente al más
antiguo:

```json
{
  "id": 3,
  "producto_id": 1,
  "tipo": "salida",
  "cantidad": -2,
  "stock_resultante": 23,
  "referencia": "venta:B001-000142",
  "motivo": null,
  "usuario_id": 3,
  "usuario_nombre": "Caja 1",
  "fecha": "2026-11-26T22:40:00.000Z"
}
```

- `tipo`: `entrada`, `salida` o `ajuste`.
- `cantidad`: positiva si el stock sube, negativa si baja.
- `referencia`: `compra:<id>` o `venta:<serie y número>`; `null` en los ajustes.
- `motivo`: texto en ajustes y anulaciones; `null` en el resto.

Errores: 400, 401, 403, 404.

## Compras

`GET /compras?buscar=&pagina=&limite=`, de la más reciente a la más antigua; `buscar`
usa la razón social del proveedor. Cada elemento:

```json
{
  "id": 1,
  "proveedor_id": 1,
  "proveedor_nombre": "Distribuidora de prueba",
  "usuario_id": 1,
  "usuario_nombre": "Administrador",
  "total": 70,
  "fecha": "2026-11-26T22:40:00.000Z"
}
```

`GET /compras/:id` agrega las líneas:

```json
"items": [
  {
    "id": 1,
    "producto_id": 2,
    "sku": "MOU-001",
    "producto_nombre": "Mouse inalámbrico",
    "cantidad": 2,
    "costo_unitario": 35,
    "subtotal": 70
  }
]
```

`POST /compras` (201, devuelve la compra con sus líneas):

```json
{
  "proveedor_id": 1,
  "items": [{ "producto_id": 2, "cantidad": 2, "costo_unitario": 35 }]
}
```

| Campo | Regla |
|---|---|
| `proveedor_id` | Proveedor existente |
| `items` | De 1 a 100 líneas, sin repetir producto |
| `items[].producto_id` | Producto existente y activo |
| `items[].cantidad` | Entero de 1 a 1 000 000 |
| `items[].costo_unitario` | Mayor que 0, hasta dos decimales |

El servidor calcula el total, sube el stock y anota el kardex en una sola transacción.
No cambia el `precio_compra` del producto. Los errores de una línea llegan como
`"campos": { "items.0.cantidad": "..." }`.

Errores: 400, 401, 403, 404 (al consultar).

## Ajustes de stock

`POST /inventario/ajustes` (solo admin):

```json
{ "producto_id": 1, "cantidad": -2, "motivo": "Conteo físico" }
```

| Campo | Regla |
|---|---|
| `producto_id` | Producto existente |
| `cantidad` | Entero distinto de 0, entre -1 000 000 y 1 000 000 |
| `motivo` | De 5 a 200 caracteres |

Responde 201 con el movimiento creado (los campos del kardex, sin `usuario_nombre`).
Errores: 400, 401, 403, 404, 409 (el stock quedaría en negativo).

Si una salida o un ajuste deja un producto en su stock mínimo, se avisa por correo al
administrador.

---

# Clientes

| Método | Ruta | Admin | Vendedor | Almacenero |
|---|---|:-:|:-:|:-:|
| GET | `/clientes`, `/clientes/:id` | ✓ | ✓ | — |
| GET | `/clientes/:id/ventas` | ✓ todas | ✓ solo las suyas | — |
| POST, PUT | `/clientes`, `/clientes/:id` | ✓ | ✓ | — |
| DELETE | `/clientes/:id` | ✓ | — | — |

`GET /clientes?buscar=&pagina=&limite=` busca por documento o nombre, sin distinguir
mayúsculas. Cada elemento:

```json
{
  "id": 1,
  "tipo_documento": "DNI",
  "documento": "12345678",
  "nombre": "Ana Pérez",
  "telefono": "987654321",
  "email": "ana@example.com",
  "direccion": "Av. Lima 123"
}
```

`telefono`, `email` y `direccion` valen `null` si no se enviaron.

`POST /clientes` (201) y `PUT /clientes/:id` (200) reciben y devuelven el cliente. `PUT`
reemplaza todos los campos. `GET /clientes/:id` responde 200 con el cliente.
`DELETE /clientes/:id` responde 204 sin cuerpo.

| Campo | Regla |
|---|---|
| `tipo_documento` | Obligatorio: `DNI` o `RUC` |
| `documento` | Obligatorio y único. DNI: 8 dígitos; RUC: 11 dígitos |
| `nombre` | Obligatorio, de 3 a 150 caracteres |
| `telefono` | Opcional, 9 dígitos y empieza con 9 |
| `email` | Opcional, con formato de correo (hasta 150 caracteres) |
| `direccion` | Opcional (hasta 200 caracteres), pero obligatoria si el tipo es `RUC` |

Un campo opcional enviado vacío (`""`) se guarda como `null`.

```json
{ "error": "Datos inválidos", "campos": { "documento": "El DNI debe tener 8 dígitos" } }
```

## Ventas de un cliente

`GET /clientes/:id/ventas?pagina=&limite=` lista las ventas del cliente, de la más
reciente a la más antigua. El administrador ve todas; el vendedor, solo las que él
registró. Cada elemento:

```json
{
  "id": 12,
  "serie_numero": "B001-000012",
  "tipo_comprobante": "boleta",
  "total": 118,
  "estado": "pagada",
  "fecha": "2026-11-28T15:30:00.000Z"
}
```

`serie_numero` es `null` mientras la venta no tenga numeración.

Errores: 400 (datos o `id` inválidos), 401, 403 (el almacenero, o un vendedor al borrar),
404 (cliente inexistente), 409 (documento repetido; al borrar, el cliente tiene ventas).

---

# Ventas

| Método | Ruta | Admin | Vendedor | Almacenero |
|---|---|:-:|:-:|:-:|
| GET | `/ventas`, `/ventas/:id` | ✓ todas | ✓ solo las suyas | — |
| POST | `/ventas` | ✓ | ✓ | — |
| PATCH | `/ventas/:id/anular` | ✓ | — | — |

Cada venta tiene esta forma (el listado no incluye `items`):

```json
{
  "id": 12,
  "serie_numero": "B001-000142",
  "tipo_comprobante": "boleta",
  "cliente_id": 1,
  "cliente_nombre": "Ana Pérez",
  "vendedor_id": 2,
  "vendedor_nombre": "Luis Huamán",
  "subtotal": 100.85,
  "igv": 18.15,
  "total": 119,
  "estado": "pagada",
  "metodo_pago": "efectivo",
  "fecha": "2026-11-28T15:30:00.000Z",
  "motivo_anulacion": null,
  "anulada_por": null,
  "anulada_en": null,
  "items": [
    {
      "producto_id": 3,
      "sku": "MON-001",
      "nombre": "Monitor 24\"",
      "cantidad": 1,
      "precio_unitario": 33.81,
      "subtotal": 33.81
    }
  ]
}
```

- `tipo_comprobante`: `boleta` o `factura`. `estado`: `pagada` o `anulada`.
  `metodo_pago`: `efectivo`, `tarjeta` o `yape`.
- `serie_numero` es la serie y el correlativo de 6 dígitos: `B001-000142` para las
  boletas y `F001-000001` para las facturas. Cada serie lleva su propia cuenta, sin
  saltos.
- `cliente_id` y `cliente_nombre` valen `null` en una boleta sin cliente.
- `motivo_anulacion`, `anulada_por` (id del usuario) y `anulada_en` valen `null` mientras
  la venta no esté anulada.

**Cómo se calculan los montos.** El `precio_venta` del producto ya incluye IGV.
`precio_unitario` y el `subtotal` de cada línea van **sin IGV**:
`precio_unitario = precio_venta ÷ 1.18` (dos decimales) y
`subtotal = cantidad × precio_unitario`. En la venta, `subtotal` es la suma de los
subtotales de las líneas (operación gravada), `total = Σ cantidad × precio_venta` es lo
que paga el cliente e `igv = total − subtotal`. Así `subtotal + igv = total` siempre. El
servidor calcula todo con los precios de la base: el cliente no los envía.

## Registrar una venta

`POST /ventas` (201, devuelve la venta completa con sus `items`):

```json
{
  "cliente_id": 1,
  "tipo_comprobante": "boleta",
  "metodo_pago": "tarjeta",
  "referencia_pago": "4111111111111111",
  "items": [{ "producto_id": 3, "cantidad": 2 }]
}
```

| Campo | Regla |
|---|---|
| `cliente_id` | Opcional en una boleta (`null` o ausente). Obligatorio en una factura, y el cliente debe tener RUC. Si se envía, el cliente debe existir |
| `tipo_comprobante` | Obligatorio: `boleta` o `factura` |
| `metodo_pago` | Obligatorio: `efectivo`, `tarjeta` o `yape` |
| `referencia_pago` | Obligatorio con `tarjeta` (solo dígitos, de 13 a 19). Con los otros métodos se ignora |
| `items` | De 1 a 100 líneas, sin repetir producto |
| `items[].producto_id` | Producto existente y activo |
| `items[].cantidad` | Entero de 1 a 1 000 000 |

- El pago se evalúa con la misma regla de `POST /pagos/simular`: si la tarjeta es
  rechazada, no se guarda nada y la respuesta es 409.
- De la tarjeta solo se guardan los últimos 4 dígitos; la API nunca devuelve el número.
- La venta, sus líneas, el pago, el descuento de stock y el kardex (una salida por línea,
  con referencia `venta:<serie_numero>`) se guardan en una sola transacción: si algo
  falla, no queda nada.
- Si una venta deja un producto en su stock mínimo, se avisa por correo al
  administrador.

Errores: 400 (datos inválidos; una factura sin cliente o con un cliente sin RUC), 401,
403, 404 (cliente o producto inexistente), 409 (producto desactivado, stock insuficiente
o pago rechazado). Los errores de validación llegan con `campos`; el resto, solo con
`error`:

```json
{ "error": "Stock insuficiente para Monitor 24\"" }
```

## Historial y comprobante

`GET /ventas?desde=&hasta=&estado=&buscar=&pagina=&limite=` responde
`{ data, total, pagina, limite }`, de la venta más reciente a la más antigua.

| Parámetro | Efecto |
|---|---|
| `desde`, `hasta` | Fechas `AAAA-MM-DD`, ambas incluidas, en hora de Lima |
| `estado` | `pagada` o `anulada` |
| `buscar` | Serie y número, o nombre o documento del cliente (hasta 60 caracteres) |

Un valor mal escrito se ignora, como en los demás listados. El vendedor solo recibe sus
ventas.

`GET /ventas/:id` responde 200 con la venta y sus `items`. Errores: 400 (`id` inválido),
401, 403, 404 (no existe, o es de otro vendedor).

## Anular una venta

`PATCH /ventas/:id/anular` (solo admin). El cuerpo es opcional:

```json
{ "motivo": "El cliente devolvió el producto" }
```

| Campo | Regla |
|---|---|
| `motivo` | Opcional, de 5 a 200 caracteres. Se guarda en `motivo_anulacion` |

Responde 200 con la venta ya anulada. En una sola transacción:

- La venta pasa a `anulada` y guarda `anulada_por` y `anulada_en`.
- El pago pasa a `anulado`.
- El stock de cada línea vuelve a subir, aunque el producto se haya desactivado, y el
  kardex anota una `entrada` con referencia `venta:<serie_numero>` y motivo
  `Anulación de venta`.

Errores: 400 (datos o `id` inválidos), 401, 403, 404, 409 (la venta ya está anulada).

---

# Pagos

`POST /pagos/simular` (admin y vendedor) dice si el pago se aprobaría. **No guarda nada**
ni toca el stock:

```json
{ "metodo_pago": "tarjeta", "referencia_pago": "4000000000000002" }
```

| Campo | Regla |
|---|---|
| `metodo_pago` | Obligatorio: `efectivo`, `tarjeta` o `yape` |
| `referencia_pago` | Obligatorio con `tarjeta` (solo dígitos, de 13 a 19). Con los otros métodos se ignora |

Responde 200 con `{ "aprobado": true, "mensaje": "Pago aprobado" }` o con
`{ "aprobado": false, "mensaje": "Tarjeta rechazada" }`. Un pago rechazado no es un
error de la API.

- Efectivo y Yape siempre se aprueban.
- La tarjeta se rechaza solo con la referencia de prueba `4000000000000002`.

`POST /ventas` aplica esta misma regla por su cuenta, así que simular antes es opcional.

Errores: 400 (datos inválidos), 401, 403.

---

# Reportes

| Método | Ruta | Admin | Vendedor | Almacenero |
|---|---|:-:|:-:|:-:|
| GET | `/reportes/resumen` | ✓ todas | ✓ solo las suyas | — |
| GET | `/reportes/productos-mas-vendidos` | ✓ | — | — |

Reglas comunes:

- Solo cuentan las ventas `pagada`: las anuladas no suman.
- `desde` y `hasta` son fechas `AAAA-MM-DD`, días de Lima, ambas incluidas. Sin ninguna, el
  rango son los últimos 30 días hasta hoy. Con solo `desde`, llega hasta hoy; con solo
  `hasta`, son los 30 días que terminan en esa fecha. Una fecha mal escrita se ignora.
- Responde 400 si `desde` es posterior a `hasta` o si el rango pasa de 366 días.
- Los montos de las ventas incluyen IGV, como el `total` de una venta.

## Resumen

`GET /reportes/resumen?desde=&hasta=`

```json
{
  "desde": "2026-03-01",
  "hasta": "2026-03-03",
  "total_vendido": 649,
  "numero_ventas": 4,
  "ticket_promedio": 162.25,
  "ventas_por_dia": [
    { "periodo": "2026-03-01", "cantidad": 1, "total": 236 },
    { "periodo": "2026-03-02", "cantidad": 0, "total": 0 },
    { "periodo": "2026-03-03", "cantidad": 3, "total": 413 }
  ],
  "ventas_por_vendedor": [
    { "vendedor_id": 2, "vendedor_nombre": "Luis Huamán", "cantidad": 3, "total": 472 },
    { "vendedor_id": 1, "vendedor_nombre": "Rosa Quispe", "cantidad": 1, "total": 177 }
  ]
}
```

- `desde` y `hasta` son el rango que se usó, también cuando no se enviaron.
- `ticket_promedio` es `total_vendido ÷ numero_ventas`, y vale 0 si no hubo ventas.
- `ventas_por_dia` trae todos los días del rango, también los que no tuvieron ventas, del
  más antiguo al más reciente.
- `ventas_por_vendedor` va de mayor a menor `total`. Los vendedores sin ventas no aparecen.
  Un vendedor solo se ve a sí mismo, y todos los demás datos del resumen son los suyos.
- Para "vendido hoy" se pide el mismo día en `desde` y en `hasta`.

Errores: 400 (rango inválido), 401, 403.

## Productos más vendidos

`GET /reportes/productos-mas-vendidos?desde=&hasta=&limite=5`, del que más unidades vendió
al que menos (a igual cantidad, el de mayor `subtotal`):

```json
[
  { "producto_id": 3, "sku": "MON-001", "nombre": "Monitor 24\"", "unidades": 4, "subtotal": 400 }
]
```

| Parámetro | Regla |
|---|---|
| `limite` | De 1 a 100, por defecto 5. Un valor mal escrito toma el valor por defecto |

`subtotal` es el importe vendido **sin IGV**: la suma de los `subtotal` de sus líneas de venta.

Errores: 400 (rango inválido), 401, 403.
