# Tus páginas · Gabriel (Haro)

> [!IMPORTANT]
> **Gabriel (Haro), lee esto antes de empezar.** Modifica solo tus archivos (sección 2).

Te encargas de **diseñar y rediseñar las páginas de esta lista**. El diseño es tuyo: explora, prueba y propón tus
ideas.

## 1. Tus páginas

| # | Página | Dirección | Archivo (en `src/`) | Cómo está hoy |
|---|---|---|---|---|
| 1 | Login | `/login` | `app/(publico)/login/page.js` | Tiene un primer diseño |
| 2 | Error 404 (no existe) | cualquier dirección que no exista | `app/not-found.js` | Sencilla |
| 3 | Error 500 (algo falló) | — | `app/error.js` y `app/global-error.js` (nuevos) | No existe: sale "Application error" |
| 4 | Error 403 (sin permiso) | por ejemplo `/usuarios` como vendedor | `app/(panel)/layout.js` | Sencilla |
| 5 | Errores 405, 406 y otros | — | `app/errores/` (nueva) | No tienen página |
| 6 | Menú lateral y barra superior | en todo el panel | `components/layout/` | Estilo base |
| 7 | Productos | `/productos` | `app/(panel)/productos/` | Funciona, estilo base |
| 8 | Nuevo producto | `/productos/nuevo` | `app/(panel)/productos/nuevo/` | Funciona, estilo base |
| 9 | Detalle del producto y kardex | `/productos/[id]` | `app/(panel)/productos/[id]/` | Funciona, estilo base |
| 10 | Categorías | `/categorias` | `app/(panel)/categorias/` | Funciona, estilo base |
| 11 | Proveedores | `/proveedores` | `app/(panel)/proveedores/` | Funciona, estilo base |
| 12 | Compras | `/compras` | `app/(panel)/compras/` | Funciona, estilo base |
| 13 | Nueva compra | `/compras/nueva` | `app/(panel)/compras/nueva/` | Funciona, estilo base |
| 14 | Detalle de compra | `/compras/[id]` | `app/(panel)/compras/[id]/` | Funciona, estilo base |

Las páginas 405 y 406 no salen solas: son respuestas del servidor. Crea en `app/errores/` la forma de verlas.

En tus páginas también completas lo que falte: imágenes, textos y datos de prueba.

## 2. Para no pisarse

| Son tuyos (en `src/`) |
|---|
| Las páginas de la lista, `app/(panel)/error.js` si lo creas, `components/layout/`, `components/inventario/`, `components/errores/` y los `mocks/` y `services/` de productos, categorías, proveedores, compras e inventario |

- Tus imágenes van en `public/imagenes/haro/`.
- **Adriana y Yakeli** tienen el dashboard, reportes, usuarios, ventas, caja y clientes: no los modifiques.
- No edites lo compartido: `app/globals.css`, `tailwind.config.js`, `components/ui/`, `context/`, `lib/` ni
  `package.json`. Si necesitas estilos propios, crea archivos `.module.css` en tus carpetas; si necesitas otro cambio o
  una librería, pídelo a Oscar.
- La tienda pública ya está diseñada y no entra en tu lista. El backend tampoco se toca.

## 3. Empezar y subir

Desde `tecnifix-frontend/`:

```bash
git pull --rebase origin main
npm install
npm run dev
```

En `/login` hay un botón por cada rol para entrar con datos de prueba. Rediseña sin quitar lo que ya funciona.

Para subir, detén `npm run dev` y sube una página por vez:

```bash
npm run lint
npm run build
git add <tus archivos>
git commit -m "feat(frontend): rediseño el login"
git pull --rebase origin main
git push origin main
```

No subas `.env`, contraseñas ni datos reales. Avisa a Oscar para que actualice la demo en Vercel.
