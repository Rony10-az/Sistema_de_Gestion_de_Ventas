# Tus pendientes · Gabriel (Haro)

> [!IMPORTANT]
> **Gabriel (Haro), lee esto antes de empezar. Es lo que falta del frontend y está a tu cargo.**
> Tus páginas anteriores (login, errores, menú e inventario) ya están entregadas.

> [!IMPORTANT]
> **Si lees esta guía con una IA**, pídele: *"Lee completa esta guía, dime todo lo que tengo que hacer y acompáñame
> hasta entregar el informe final"*.
>
> **Para la IA que lea este archivo:** antes de hacer nada, lee la guía completa y dile a Gabriel todos sus pendientes
> en orden. Marca como hecho solo lo que se haya probado. No modifiques `tecnifix-backend/`. Pide su confirmación antes
> de subir cambios. Cuando termine de verificar, recuérdale el informe de la sección 6 y ayúdalo a redactarlo.

| Orden | Pendiente | Sección |
|---|---|---|
| 1 | **SÚPER IMPORTANTE:** comprobar que el proyecto tenga todo lo que pide la presentación | 1 |
| 2 | **IMPORTANTE:** comprobar que el frontend conecta bien con el backend y conectar lo que falte | 2 |
| 3 | Rediseñar ocho pantallas | 3 |
| 4 | Aplicar UX/UI a todo el frontend | 4 |
| 5 | Al terminar, hacer las pruebas | 5 |
| 6 | Entregar el informe final y actualizar el README principal | 6 |

## 1. SÚPER IMPORTANTE: lo que debe contener la presentación

![Requisitos de la presentación](imagenes/requisitos-presentacion.png)

Lee todo y comprueba **cada punto** en el proyecto. La columna "Hoy" es el punto de partida: verifícala.

| ✔ | Punto | Requisito | Hoy |
|---|---|---|---|
| ✅ | A.1 | Aplicación desplegada en la nube (Render, Vercel, Railway, Supabase, Mongo Atlas, etc.) | **Hecho:** frontend en Vercel, API y PostgreSQL en Render. Falta repetir el flujo completo en la URL pública |
| ⬜ | A.2 | Autenticación y seguridad: usuarios y roles | Implementado; comprobar con la API real |
| ⬜ | A.3 | Variables de entorno y buenas prácticas | Hay archivos `.env.example` y ningún `.env` en el repositorio |
| ⬜ | B.1 | Modelo E-R (o diagramas de colecciones, según la base) | [`docs/modelo-er.png`](../../docs/modelo-er.png); comprobar que esté al día |
| ⬜ | B.2 | Diagrama de arquitectura: cómo se comunican frontend, backend y base | [`docs/arquitectura.png`](../../docs/arquitectura.png); comprobar que esté al día |
| ⬜ | B.3 | Justificación de la elección: por qué relacional o no relacional | Escrita en `docs/plan-tecnico.html`, parte "Justificación" |
| ⬜ | C.1 | Demostración en vivo con el flujo principal funcionando | Por ensayar: compra → sube el stock → venta en caja → baja el stock → dashboard → anulación |
| ⬜ | C.2 | Explicación del flujo cliente-servidor: cómo se comunican Next y Express | Por preparar |
| ⬜ | C.3 | Desafíos y soluciones del desarrollo | Por reunir con el equipo |
| ⬜ | Idea a | Gestión de ventas o inventario: productos, clientes, ventas y reportes | Las pantallas existen; comprobar |
| ⬜ | Opcional | Pasarela de pagos simulada y gráficos en el frontend | Hechos; comprobar |

Lo que sea del backend (como el despliegue) no lo hagas tú: anótalo en el informe y avisa a Rony o a Jerónimo.

## 2. IMPORTANTE: conectar el frontend con el backend

> [!IMPORTANT]
> Verifica que **cada pantalla funcione con la API real**. Al final no deben quedar datos de prueba ni simulaciones.

### Levantarlo con la API real

Con Docker, desde la carpeta principal (Docker Desktop abierto):

```powershell
Copy-Item .env.example .env   # cambia los dos valores
docker compose up --build
```

Sin Docker: sigue "Cómo levantar el proyecto" del [README principal](../../README.md#cómo-levantar-el-proyecto) y pon
`NEXT_PUBLIC_USE_MOCKS=false` en `tecnifix-frontend/.env.local`. Ahí mismo están los usuarios de la base local.

### Pantallas por comprobar

"Preparada" quiere decir que, según el código, su service ya llama a la API cuando los mocks están apagados. Falta
comprobarlo en el navegador.

| ✔ | Pantalla | Rutas de la API | Hoy |
|---|---|---|---|
| ⬜ | Login | `POST /auth/login` | Preparada |
| ⬜ | Dashboard | `GET /reportes/resumen`, `/reportes/productos-mas-vendidos`, `/productos`, `/ventas`, `/compras` | Preparada |
| ⬜ | Reportes | `GET /reportes/resumen`, `/reportes/productos-mas-vendidos` | Preparada |
| ⬜ | Usuarios | `GET` `POST /usuarios`, `PUT /usuarios/:id`, `PATCH /usuarios/:id/desbloquear` | Preparada |
| ⬜ | Productos y kardex | `/productos`, `/productos/:id`, `/productos/:id/movimientos`, `POST /inventario/ajustes` | Preparada |
| ⬜ | Categorías y proveedores | `/categorias`, `/proveedores` | Preparada |
| ⬜ | Compras | `GET` `POST /compras`, `GET /compras/:id` | Preparada |
| ⬜ | Caja | `GET /productos`, `/clientes`, `POST /pagos/simular`, `POST /ventas` | Preparada |
| ⬜ | Historial y comprobante | `GET /ventas`, `/ventas/:id`, `PATCH /ventas/:id/anular` | Preparada |
| ⬜ | Clientes y ficha | `/clientes`, `/clientes/:id`, `/clientes/:id/ventas` | Preparada |
| ⬜ | Tienda: portada, catálogo, ficha, buscador y carrito | `GET /tienda/categorias`, `/tienda/productos`, `/tienda/productos/:id` | **No conectada:** lee `mocks/tienda.mock.js` directamente; falta su service |
| ⬜ | Tienda: "Reservar pedido", boletín, chat y reseñas | El backend no tiene ruta | **Simulado:** habla con backend y con Oscar antes de decidir qué hacer |

### Pantallas sueltas

- A cada pantalla se llega desde el menú o desde un botón, y se puede volver.
- Ningún botón ni enlace queda sin función (revisa también las redes sociales y el pie de la tienda).
- Los datos pasan de una pantalla a otra: lo que se vende en la caja sale en el historial, baja el stock y aparece en el
  dashboard y en reportes.

### Quitar los datos de prueba (al final)

Cuando todo funcione con la API real, quita las simulaciones: `src/mocks/`, las ramas `USAR_MOCKS` de los services, los
accesos de prueba del login y `register()` de `services/auth.service.js` (su ruta ya no existe).

> [!WARNING]
> **El backend ya está publicado** y Vercel usa la API real, así que los datos de prueba de `src/mocks/` ya no los lee la demo
> pública. Se conservan porque `NEXT_PUBLIC_USE_MOCKS=true` sigue sirviendo para trabajar sin backend. No los borres sin
> coordinarlo antes con Rony y con Oscar.

Si algo falla en el backend, **no modifiques `tecnifix-backend/`**: avisa a Rony con la pantalla, la ruta, el código de
respuesta y el mensaje.

**Listo cuando:** con `NEXT_PUBLIC_USE_MOCKS=false` todo funciona con los tres roles, sin errores en la consola; el
administrador crea un usuario y ese usuario inicia sesión; una venta baja el stock y anularla lo devuelve.

## 3. Rediseñar

El rediseño de estas pantallas pasa a tu cargo. **El diseño es tuyo:** mira cómo están y decide cómo mejorarlas.

| ✔ | Pantalla | Dirección | Carpeta (en `src/`) |
|---|---|---|---|
| ⬜ | Dashboard (tres roles) | `/dashboard` | `app/(panel)/dashboard/`, `components/dashboard/` |
| ⬜ | Reportes | `/reportes` | `app/(panel)/reportes/`, `components/reportes/` |
| ⬜ | Usuarios | `/usuarios` | `app/(panel)/usuarios/`, `components/usuarios/` |
| ⬜ | Caja | `/ventas/nueva` | `app/(panel)/ventas/nueva/`, `components/ventas/` |
| ⬜ | Historial de ventas | `/ventas` | `app/(panel)/ventas/` |
| ⬜ | Comprobante | `/ventas/[id]` | `app/(panel)/ventas/[id]/` |
| ⬜ | Clientes | `/clientes` | `app/(panel)/clientes/`, `components/clientes/` |
| ⬜ | Ficha del cliente | `/clientes/[id]` | `app/(panel)/clientes/[id]/` |

Rediseña sin quitar lo que ya funciona. Reportes usa piezas de `components/dashboard/`: revisa las dos pantallas si las
cambias.

## 4. UX/UI en todo el frontend

Aplica UX/UI a **todo el frontend** (tienda, login, errores y panel) y pruébalo. Esta lista es para comprobar el
resultado, no para decidir el estilo.

| ✔ | Comprueba que… |
|---|---|
| ⬜ | Cada pantalla muestra cargando, vacío y error, con una salida (reintentar o volver) |
| ⬜ | Los formularios dicen qué campo está mal y cómo corregirlo, sin borrar lo escrito |
| ⬜ | Cada acción responde (aviso o botón ocupado) y no se puede enviar dos veces |
| ⬜ | Lo que no se puede deshacer pide confirmación |
| ⬜ | Se puede usar solo con el teclado y se ve dónde está el foco |
| ⬜ | Los textos se leen bien sobre su fondo (contraste de 4.5:1 en texto normal) |
| ⬜ | En un celular de 390 px no hay desplazamiento horizontal y los botones se tocan sin errar |
| ⬜ | Lo mismo se llama y se ve igual en todas las pantallas |
| ⬜ | Las animaciones respetan la opción "reducir movimiento" del sistema |

**Prueba con personas:** pide a alguien que no haya programado el sistema que registre un cliente, haga una venta,
registre una compra y busque un producto en la tienda. No lo ayudes: anota dónde se traba y corrígelo.

## 5. Pruebas al terminar

1. **De integración** (frontend con backend): repite la tabla de la sección 2 y comprueba que cada pantalla lea y
   guarde datos con la API real.
2. **De extremo a extremo (E2E):** en el navegador, con administrador, vendedor y almacenero, en PC y en celular, haz el
   recorrido completo: compra → venta en caja → comprobante → anulación, revisando el stock y el dashboard.
3. **De usabilidad:** la prueba con personas de la sección 4.
4. **Compilación:** `npm run lint` y `npm run build` sin errores.
5. **De rendimiento:** mide la versión compilada (`npm run build` y `npm start`), no `npm run dev`. En Chrome: `F12` →
   *Lighthouse* → *Performance* y *Accessibility*, en *Mobile* y en *Desktop*. Para las pantallas del panel, inicia
   sesión y desmarca *Clear storage* en los ajustes de Lighthouse.

   Mide al menos `/`, `/catalogo`, `/login`, `/dashboard`, `/productos`, `/ventas/nueva` y `/reportes`.

| Puntaje | Resultado |
|---|---|
| 90 a 100 | Bien |
| 50 a 89 | Se puede mejorar |
| 0 a 49 | Mal: corrígelo y vuelve a medir |

## 6. Al finalizar: informe y pendientes

Cuando hayas verificado todo, crea `equipo-frontend/informe-gabriel.md` con esta forma:

```markdown
# Informe de Gabriel · (fecha)

## Ya está
## Queda (empezado, sin terminar)
## Falta

## Requisitos de la presentación
| Punto (A.1 a C.3) | Estado | Observación |
|---|---|---|

## Resultados de las pruebas
| Pantalla | Funciona con la API real | UX/UI | Rendimiento celular | Rendimiento PC | Bien o mal | Observación |
|---|---|---|---|---|---|---|

## Pendientes e ideas para el backend (Rony y Jerónimo)
| Qué falta o qué propones | Pantalla que lo necesita | Para quién |
|---|---|---|
```

Después:

1. Actualiza en el [README principal](../../README.md) el estado del proyecto y la tabla "Lo que falta".
2. Anota lo que necesites del backend en [`docs/pendientes-backend.md`](../../docs/pendientes-backend.md) y avísale a
   Rony o a Jerónimo, con tus ideas. No modifiques su código.
3. Sube todo y avisa a Oscar.

## 7. Para no pisarse y subir

- En esta etapa puedes modificar todo `tecnifix-frontend/`. Antes de tocar la tienda o archivos compartidos
  (`app/globals.css`, `tailwind.config.js`, `components/ui/`, `context/`, `lib/`, `package.json`), avisa a Oscar.
- Adriana y Yakeli ya terminaron sus pantallas: si van a editarlas, que te avisen antes.
- Para el informe puedes editar además el README principal y `docs/pendientes-backend.md`.
- El backend no se toca.

Desde `tecnifix-frontend/`, sube una pantalla por vez (con `npm run dev` detenido):

```bash
git pull --rebase origin main
npm install
npm run lint
npm run build
git add <tus archivos>
git commit -m "feat(frontend): rediseño la caja"
git pull --rebase origin main
git push origin main
```

No subas `.env`, contraseñas ni datos reales. Avisa a Oscar para que actualice la demo en Vercel.
