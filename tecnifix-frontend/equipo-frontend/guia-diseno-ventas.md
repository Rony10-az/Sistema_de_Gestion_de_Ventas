# Sus páginas · Adriana y Yakeli

> [!IMPORTANT]
> **Adriana y Yakeli, lean esto antes de empezar.** Cada una toma un bloque y modifica solo sus archivos (sección 2).

Se encargan de **diseñar y completar las páginas de esta lista**. El diseño es de ustedes: exploren, prueben y
propongan sus ideas.

Completar significa todo lo que le falte al frontend en esas páginas: crear las que no existen y poner las imágenes,
los textos y los datos que falten.

## 1. Sus páginas

Están en dos bloques para que cada una tome uno y no se pisen.

### Bloque A · administración e inicio

| # | Página | Dirección | Carpeta (en `src/`) | Cómo está hoy |
|---|---|---|---|---|
| A1 | Dashboard de administrador, vendedor y almacenero | `/dashboard` | `app/(panel)/dashboard/` | Solo dice "Panel principal" |
| A2 | Reportes | `/reportes` | `app/(panel)/reportes/` | No existe (sale 404) |
| A3 | Usuarios | `/usuarios` | `app/(panel)/usuarios/` | "Sección en construcción" |

- Reportes ya tiene datos: `services/reportes.service.js`.
- El backend ya tiene las rutas de usuarios (`docs/API.md`, sección "Usuarios"). En el front faltan
  `mocks/usuarios.mock.js` y `services/usuarios.service.js` con esa misma forma, incluido desbloquear una cuenta.
- Para gráficos hace falta una librería: pídanla a Oscar.

### Bloque B · ventas y clientes

| # | Página | Dirección | Carpeta (en `src/`) | Cómo está hoy |
|---|---|---|---|---|
| B1 | Caja (nueva venta) | `/ventas/nueva` | `app/(panel)/ventas/nueva/` | No existe (sale "Venta no encontrada") |
| B2 | Historial de ventas | `/ventas` | `app/(panel)/ventas/` | Funciona, estilo base |
| B3 | Comprobante y anulación | `/ventas/[id]` | `app/(panel)/ventas/[id]/` | Funciona, estilo base |
| B4 | Clientes | `/clientes` | `app/(panel)/clientes/` | Funciona, estilo base |
| B5 | Ficha del cliente | `/clientes/[id]` | `app/(panel)/clientes/[id]/` | Funciona, estilo base |

Por completar en este bloque:

- La caja ya tiene sus funciones: `crearVenta()` y `simularPago()`.
- La anulación todavía no pide ni envía el motivo.
- No se puede eliminar un cliente.
- Una boleta sin cliente deja el nombre vacío y un enlace roto.

## 2. Para no pisarse

| Bloque | Archivos propios (en `src/`) |
|---|---|
| A | `app/(panel)/dashboard/`, `reportes/`, `usuarios/`, `components/dashboard/`, `components/reportes/`, `components/usuarios/`, `mocks/` y `services/` de reportes y usuarios |
| B | `app/(panel)/ventas/`, `clientes/`, `components/ventas/`, `components/clientes/`, `mocks/` y `services/` de ventas, pagos y clientes |

- Las imágenes van en `public/imagenes/bloque-a/` o `public/imagenes/bloque-b/`.
- Pueden **usar** las funciones del otro bloque y las de inventario, pero no modificarlas: se le pide a su dueño.
  `services/fechas-lima.js` lo usan los dos bloques: avísense antes de cambiarlo.
- **Gabriel (Haro)** tiene el login, las páginas de error, el menú del panel, productos, categorías, proveedores y
  compras: no los modifiquen.
- No editen lo compartido: `app/globals.css`, `tailwind.config.js`, `components/ui/`, `context/`, `lib/` ni
  `package.json`. Si necesitan estilos propios, creen archivos `.module.css` en sus carpetas; para otro cambio, pídanlo
  a Oscar.
- La tienda pública ya está diseñada y no entra en su lista. El backend no se toca desde estas tareas.

## 3. Empezar y subir

Desde `tecnifix-frontend/`:

```bash
git pull --rebase origin main
npm install
npm run dev
```

En `/login` hay un botón por cada rol para entrar con datos de prueba. Rediseñen sin quitar lo que ya funciona.

Para subir, detengan `npm run dev` y suban una página por vez:

```bash
npm run lint
npm run build
git add <sus archivos>
git commit -m "feat(frontend): agrego la caja para registrar ventas"
git pull --rebase origin main
git push origin main
```

No suban `.env`, contraseñas ni datos reales. Avisen a Oscar para que actualice la demo en Vercel.
