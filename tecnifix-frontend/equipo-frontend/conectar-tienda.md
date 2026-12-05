# Conectar la tienda con el backend

**Para:** Gabriel (conexión) y Oscar (tienda) · **De:** Jerónimo (backend de inventario y reservas) · **Actualizado:** 30 de noviembre de 2026

> [!IMPORTANT]
> **Estado al 5 de diciembre de 2026.** La conexión ya está implementada y se verifica con Express y PostgreSQL en
> local. Con `NEXT_PUBLIC_USE_MOCKS=false`, la tienda usa los endpoints públicos. Admin y vendedor ven las reservas en
> `/reservas`. **Vercel ya usa la API publicada** (`https://tecnifix-api.onrender.com`, `NEXT_PUBLIC_USE_MOCKS=false`) y
> lista los 25 productos de la base de Render; falta registrar una reserva real en ella. Solo el origen de Vercel pasa
> el CORS: para probar desde `localhost` contra Render hay que añadirlo a `CORS_ORIGIN`.
>
> Para presentar, ejecuta las indicaciones de la sección 0 con la migración `006`. Abre la portada, busca `ICE-003`,
> agrega el producto al carrito y registra una reserva con datos de ensayo. Entra como admin o vendedor, abre
> **Reservas** y comprueba el número del pedido. El stock se mantiene hasta cobrar la venta.
>
> Lo que sigue es la guía original de implementación. Para el código vigente, consulta
> [el servicio de tienda](../src/services/tienda.service.js) y [el estado de la entrega](informe-gabriel.md).

## 0. Levantar todo

```bash
git pull --rebase origin main

# Terminal 1: backend
cd tecnifix-backend
npm install
npm run db:setup      # incluye las migraciones 005 (reservas) y 006 (marca y foto)
npm run dev

# Terminal 2: frontend
cd tecnifix-frontend
npm install
npm run dev
```

En `tecnifix-frontend/.env.local`:

```
NEXT_PUBLIC_API_URL=http://localhost:4000
NEXT_PUBLIC_USE_MOCKS=false
```

Comprueba que `http://localhost:4000/tienda/productos` muestra productos. Reinicia `npm run dev` si cambiaste `.env.local`.

## Estado de cada paso

| Paso | Qué hace | Código |
|---|---|---|
| 1 | Service de la tienda | Completo, para copiar |
| 2 | Carrito con productos de la base | Completo, para copiar |
| 3 | Formulario de reserva | Completo, para copiar |
| 4 | Catálogo, ficha y buscador | **Por programar**: aquí están las indicaciones |

Los pasos 1 a 3 compilan y la reserva se probó en el navegador. Hasta terminar el paso 4, el catálogo muestra productos de
prueba (ids 101 en adelante) que el carrito ya no reconoce. **Sube los cuatro pasos juntos.**

## 1. Crear `src/services/tienda.service.js`

La API envía `marca` e `imagen_url` (pueden ser `null`), pero no `slug`, `ficha`, `para` ni calificaciones: el service
los completa con valores genéricos o vacíos para que las pantallas actuales no fallen. El `slug` es el `id`.

```js
// Tienda pública: catálogo y reservas, sin sesión (o datos de prueba si USAR_MOCKS).

import { apiFetch } from '../lib/fetcher';
import { USAR_MOCKS, simular } from '../lib/mock';
import { CATEGORIAS, PRODUCTOS, foto } from '../mocks/tienda.mock';

// Imagen genérica para los productos sin foto.
const SIN_FOTO = foto('photo-1760377821967-8bb2f250e041');

const aSlug = (texto) =>
  texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Deja un producto de la API con la forma que esperan las pantallas.
const adaptar = (p) => ({
  ...p,
  slug: String(p.id),
  marca: p.marca ?? 'TecniFix',
  imagenes: [p.imagen_url ?? SIN_FOTO],
  resumen: p.descripcion ?? '',
  descripcion: p.descripcion ?? '',
  ficha: [],
  para: [],
  calificacion: 0,
  resenas: 0,
  etiqueta: null,
  precio_anterior: null,
});

export async function listarCategoriasTienda() {
  if (USAR_MOCKS) return simular(CATEGORIAS);
  const categorias = await apiFetch('/tienda/categorias');
  return categorias.map((c) => ({ ...c, slug: aSlug(c.nombre), resumen: '' }));
}

// Todos los productos activos (la API entrega hasta 100 por página).
export async function listarProductosTienda() {
  if (USAR_MOCKS) return simular(PRODUCTOS);
  const todos = [];
  let total = 0;
  let pagina = 1;
  do {
    const respuesta = await apiFetch(`/tienda/productos?pagina=${pagina}&limite=100`);
    total = respuesta.total;
    todos.push(...respuesta.data);
    if (!respuesta.data.length) break;
    pagina += 1;
  } while (todos.length < total);
  return todos.map(adaptar);
}

export async function obtenerProductoTienda(id) {
  if (USAR_MOCKS) return simular(PRODUCTOS.find((p) => String(p.id) === String(id)) ?? null);
  return adaptar(await apiFetch(`/tienda/productos/${id}`));
}

// datos: { nombre, documento, telefono, items: [{ producto_id, cantidad }] }
export function crearReserva(datos) {
  if (USAR_MOCKS) return simular({ id: 1, estado: 'pendiente', items: datos.items }, 700);
  return apiFetch('/tienda/reservas', { method: 'POST', body: datos });
}
```

## 2. Cambiar `src/context/CarritoContext.js`

**2.1** Cambia la importación:

```js
// antes
import { PRODUCTOS } from '../mocks/tienda.mock';
// después
import { listarProductosTienda } from '../services/tienda.service';
```

**2.2** `leerGuardado` recibe la lista de productos:

```js
function leerGuardado(productos) {
  try {
    const datos = JSON.parse(localStorage.getItem(CLAVE) || '[]');
    return Array.isArray(datos) ? datos.filter((l) => productos.some((x) => x.id === l.id) && l.cantidad > 0) : [];
  } catch {
    return [];
  }
}
```

**2.3** Dentro de `CarritoProvider`, agrega el estado y reemplaza el primer `useEffect`:

```js
  const [productos, setProductos] = useState([]);

  useEffect(() => {
    listarProductosTienda()
      .then((lista) => {
        setProductos(lista);
        setLineas(leerGuardado(lista));
        setListo(true);
      })
      .catch(() => toast.error('No se pudo cargar el carrito. Recarga la página.'));
  }, []);
```

**2.4** Reemplaza los dos `PRODUCTOS` que quedan por `productos` y agrégalo a las dependencias:

- En `cambiarCantidad`: `productos.find(...)` y el arreglo final pasa de `[]` a `[productos]`.
- En `valor`: `productos.find(...)` y agrega `productos` a las dependencias del `useMemo`.

## 3. Formulario de reserva

**3.1** Crea `src/components/tienda/FormularioReserva.jsx`:

```jsx
'use client';

// Datos del cliente para reservar el carrito. El backend vuelve a validar todo.

import { useState } from 'react';
import { LoaderCircle } from 'lucide-react';
import { toast } from 'sonner';
import { crearReserva } from '../../services/tienda.service';

const CAMPOS = [
  { id: 'nombre', texto: 'Nombre', maxLength: 150, autoComplete: 'name' },
  { id: 'documento', texto: 'DNI o RUC', maxLength: 11, inputMode: 'numeric' },
  { id: 'telefono', texto: 'Celular', maxLength: 9, inputMode: 'numeric', autoComplete: 'tel-national' },
];

function validar({ nombre, documento, telefono }) {
  const errores = {};
  if (nombre.length < 3) errores.nombre = 'Escribe al menos 3 caracteres.';
  if (!/^(\d{8}|\d{11})$/.test(documento)) errores.documento = 'DNI de 8 dígitos o RUC de 11.';
  if (!/^9\d{8}$/.test(telefono)) errores.telefono = '9 dígitos, empezando con 9.';
  return errores;
}

export function FormularioReserva({ items, alReservar }) {
  const [datos, setDatos] = useState({ nombre: '', documento: '', telefono: '' });
  const [errores, setErrores] = useState({});
  const [enviando, setEnviando] = useState(false);

  async function enviar(e) {
    e.preventDefault();
    const limpios = Object.fromEntries(Object.entries(datos).map(([k, v]) => [k, v.trim()]));
    const locales = validar(limpios);
    setErrores(locales);
    if (Object.keys(locales).length) return;

    setEnviando(true);
    try {
      const reserva = await crearReserva({
        ...limpios,
        items: items.map(({ producto, cantidad }) => ({ producto_id: producto.id, cantidad })),
      });
      toast.success(`Pedido reservado (N.º ${reserva.id})`, { description: 'Te esperamos en tienda para pagar.' });
      alReservar();
    } catch (error) {
      setErrores(error.campos ?? {});
      // Errores de productos (items.0.producto_id, etc.): se muestra el primero.
      const deProducto = Object.entries(error.campos ?? {}).find(([k]) => k.startsWith('items'));
      toast.error(deProducto?.[1] ?? error.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={enviar} noValidate className="mt-4 flex flex-col gap-2">
      {CAMPOS.map(({ id, texto, ...atributos }) => (
        <label key={id} className="text-xs text-muted-foreground">
          {texto}
          <input
            id={`reserva-${id}`}
            {...atributos}
            value={datos[id]}
            disabled={enviando}
            aria-invalid={Boolean(errores[id])}
            onChange={(e) => setDatos({ ...datos, [id]: e.target.value })}
            className="mt-1 h-10 w-full rounded-xl border border-white/10 bg-white/[0.03] px-3 text-sm text-white outline-none focus:border-primary"
          />
          {errores[id] && <span role="alert" className="mt-1 block text-destructive">{errores[id]}</span>}
        </label>
      ))}
      <button type="submit" disabled={enviando} className="th-boton mt-2 !h-12 w-full">
        {enviando && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
        {enviando ? 'Reservando…' : 'Reservar pedido'}
      </button>
    </form>
  );
}
```

**3.2** En `src/components/tienda/CarritoLateral.jsx`:

- Borra la función `reservar` completa y la línea `const [enviando, setEnviando] = useState(false);`.
- Borra las importaciones de `useState`, `toast`, `simular` y `LoaderCircle`.
- Importa el formulario: `import { FormularioReserva } from './FormularioReserva';`
- Reemplaza el botón `Reservar pedido` (todo el `<button ... onClick={reservar}>…</button>`) por:

```jsx
              <FormularioReserva items={items} alReservar={() => { vaciar(); setAbierto(false); }} />
```

- Para que el formulario entre en pantallas bajas, en el `SheetContent` agrega la clase `overflow-y-auto`.

## 4. Catálogo, ficha y buscador (por programar)

| Archivo (`src/`) | Cambio |
|---|---|
| `components/tienda/CatalogoCliente.jsx` | Cargar con `listarProductosTienda()` y `listarCategoriasTienda()` en un `useEffect`; buscar la categoría en esa lista en vez de `categoriaPorId` y `categoriaPorSlug` |
| `components/tienda/FiltrosCatalogo.jsx` | Recibir las categorías por props |
| `components/tienda/TarjetaProducto.jsx` | Recibir o buscar la categoría de la API; ocultar `Estrellas` si `resenas` es 0 |
| `app/(tienda)/catalogo/[slug]/page.js` | Quitar `generateStaticParams`; cargar con `obtenerProductoTienda(params.slug)` |
| `components/tienda/FichaProducto.jsx` | La categoría puede no estar en el mock: usar la de la API. La garantía no debe depender de `categoria_id === 5` |
| `components/tienda/BuscadorTienda.jsx` y `PieTienda.jsx` | Usar las listas de la API |

Cuidado con:

- **Ids distintos:** las categorías y productos de la base no coinciden con los del mock. `categoriaPorId` del mock devuelve
  otra categoría o `undefined`.
- **Portada:** varias secciones usan `productoPorSlug` del mock. Pueden quedarse como contenido de ejemplo, pero sus
  enlaces a `/catalogo/<slug>` no existirán en la API.
- **Docker:** `http://localhost:4000` funciona desde el navegador, no desde el servidor de Next dentro del contenedor. Carga
  los datos en componentes de cliente.
- **CI:** `npm run build` corre sin backend; no llames a la API durante la compilación.

## Errores de la reserva

| Código | Cuándo | Qué mostrar |
|---|---|---|
| 400 | Datos inválidos o producto no disponible (`campos`) | El mensaje junto al campo |
| 409 | `Stock insuficiente para <producto>` | El mensaje de la API |
| 429 | Más de 10 envíos en 15 minutos desde la misma IP | El mensaje de la API; en local se reinicia el backend |

La API acepta hasta 20 productos por reserva y 100 unidades de cada uno.

## Comprobar

1. `npm run lint` y `npm run build` sin errores.
2. En la tienda salen los productos de la base (por ejemplo `TEC-001`).
3. Agregar al carrito, llenar el formulario y reservar: aparece el número de reserva.
4. Entrar con el administrador y consultar `GET /reservas`: está el pedido. El stock no cambió.
5. Con `NEXT_PUBLIC_USE_MOCKS=true` la tienda sigue funcionando.
