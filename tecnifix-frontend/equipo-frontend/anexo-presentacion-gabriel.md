# Anexo para la presentación de TecniFix

## Modelo entidad-relación

El modelo de negocio tiene 14 tablas tras aplicar las migraciones 001 a 005. El siguiente resumen complementa la imagen anterior de 11 tablas. El contador de comprobantes se consulta dentro de la transacción de venta.

```mermaid
erDiagram
  USUARIOS ||--o{ VENTAS : registra
  USUARIOS |o--o{ VENTAS : anula
  CLIENTES |o--o{ VENTAS : titular
  CATEGORIAS ||--o{ PRODUCTOS : agrupa
  VENTAS ||--o{ VENTA_DETALLE : contiene
  PRODUCTOS ||--o{ VENTA_DETALLE : se_vende
  VENTAS ||--o{ PAGOS : recibe
  USUARIOS ||--o{ COMPRAS : registra
  PROVEEDORES ||--o{ COMPRAS : suministra
  COMPRAS ||--o{ COMPRA_DETALLE : contiene
  PRODUCTOS ||--o{ COMPRA_DETALLE : se_recibe
  USUARIOS ||--o{ MOVIMIENTOS_INVENTARIO : registra
  PRODUCTOS ||--o{ MOVIMIENTOS_INVENTARIO : cambia_stock
  RESERVAS ||--|{ RESERVA_DETALLE : contiene
  PRODUCTOS ||--o{ RESERVA_DETALLE : se_solicita
  SERIES_COMPROBANTE {
    string serie PK
    string tipo_comprobante
    int ultimo_numero
  }
  RESERVAS {
    int id PK
    string nombre
    string documento
    string telefono
    string estado
    datetime fecha
  }
  RESERVA_DETALLE {
    int id PK
    int reserva_id FK
    int producto_id FK
    int cantidad
  }
```

## Cómo explicar el flujo cliente-servidor

```mermaid
flowchart LR
  A["Navegador con Next.js"] -->|"HTTP y JSON. JWT para el panel"| B["API de Express"]
  B --> C["Validación y permisos"]
  C --> D["Servicios y repositorios"]
  D -->|"SQL y transacciones"| E["PostgreSQL"]
  E --> D --> B -->|"Respuesta JSON"| A
```

1. El usuario entra por `POST /auth/login`. Express valida sus credenciales y devuelve un JWT con la información necesaria para identificar la sesión.
2. Las pantallas del panel envían el token en `Authorization`. Express comprueba la sesión y el rol antes de ejecutar la operación. La tienda usa rutas públicas de lectura y reservas.
3. Una compra añade stock y deja una entrada en el kardex. Una venta registra comprobante, pago y salida de stock dentro de una transacción. La anulación devuelve el stock.
4. El dashboard y los reportes vuelven a consultar la información guardada. Una reserva de la tienda queda pendiente y conserva el stock hasta que se cobre la venta.

**Por qué PostgreSQL.** Las ventas, sus líneas, los pagos y el inventario necesitan relaciones explícitas y cambios que se confirmen juntos. Las claves foráneas mantienen la integridad entre tablas y las transacciones evitan guardar comprobantes o pagos sin actualizar el stock.

## Desafíos para explicar

| Desafío | Solución |
|---|---|
| Doble clic al cobrar | La caja bloquea el envío mientras se procesa. Si la venta ya existe, muestra el acceso al comprobante en vez de habilitar el cobro otra vez. |
| Un inventario compartido entre roles y operaciones | Express valida permisos. Las compras, ventas y anulaciones dejan movimientos en PostgreSQL que el panel consulta mediante el kardex. |
| Lectura de listados en celulares | Las vistas adaptan las tablas a tarjetas con etiquetas y mantienen los enlaces a los detalles. |
| Diferencia entre la prueba local y la publicación | La verificación funcional usa Express y PostgreSQL. El despliegue público necesita una API y una base publicadas, variables de entorno y CORS para el dominio de Vercel. |

## Ensayo de la demo

1. Iniciar sesión como almacenero, registrar una compra y mostrar la entrada en el kardex.
2. Iniciar sesión como vendedor, buscar el SKU en caja y emitir una boleta con el simulador de pago.
3. Abrir el comprobante y compararlo con el historial y el dashboard.
4. Iniciar sesión como administrador, anular la venta con motivo y comprobar la devolución del stock en el kardex.

## Prueba con una persona ajena al equipo

Usar una base de ensayo. Dar a la persona las tareas en el orden indicado, con el rol adecuado, y observar sin señalar botones ni rutas.

| Tarea | Qué anotar |
|---|---|
| Registra un cliente con DNI | Si distingue los campos obligatorios y puede corregir un dato inválido. |
| Haz una venta y abre su comprobante | Si encuentra el producto, identifica el total y llega al comprobante. |
| Registra una compra | Si encuentra el proveedor, agrega una línea y reconoce el total. |
| Busca un repuesto en la tienda | Si llega a la ficha y reconoce precio y stock. |

Registrar el dispositivo, las tareas completadas y el punto exacto de cada duda. Usar datos ficticios durante el ensayo.
