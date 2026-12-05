// Datos del menú de la tienda (cabecera, menú de celular y pie).

// Con la API, cada enlace del diseño apunta al producto o la categoría real.
function menuReal({ productoDelDiseno, categoriaDelDiseno }) {
  const resolver = (href) => {
    if (href.startsWith('/catalogo?categoria=')) {
      const categoria = categoriaDelDiseno(href.split('=')[1]);
      return categoria ? cat(categoria.slug) : null;
    }
    if (href.startsWith('/catalogo/')) {
      const producto = productoDelDiseno(href.split('/')[2]);
      return producto ? `/catalogo/${producto.slug}` : null;
    }
    return href;
  };
  return MENU.map((seccion) => {
    const enlaces = seccion.enlaces
      .map((enlace) => ({ ...enlace, href: resolver(enlace.href) }))
      .filter((enlace) => enlace.href);
    const principal = resolver(seccion.enlace.href);
    if (!principal || !enlaces.length) return null;
    return {
      ...seccion,
      enlaces,
      enlace: { ...seccion.enlace, href: principal },
      destacado: seccion.destacado && productoDelDiseno(seccion.destacado)?.slug,
    };
  }).filter(Boolean);
}

export function menuDesdeCatalogo(catalogo) {
  const { demo, categorias, productos } = catalogo;
  if (demo) return MENU;
  const completo = menuReal(catalogo);
  if (completo.length > 1) return completo;
  return [{
    id: 'catalogo', titulo: 'Catálogo', nombre: 'Catálogo', eyebrow: 'Inventario de TecniFix',
    descripcion: 'Explora los productos por categoría, consulta el stock y reserva tu pedido.',
    enlace: { texto: 'Ver todo el catálogo', href: '/catalogo' },
    enlaces: categorias.map(({ nombre, slug }) => ({ texto: nombre, href: cat(slug) })),
    destacado: productos.find((producto) => producto.stock > 0)?.slug,
  }, { ...MENU.at(-1), descripcion: 'Revisa cómo funciona la reserva y consulta las preguntas frecuentes.' }];
}

const cat = (slug) => `/catalogo?categoria=${slug}`;

export const MENU = [
  {
    id: 'energia',
    titulo: 'Energía',
    nombre: 'Cargadores y cables',
    eyebrow: 'Energía y conexión',
    descripcion: 'Cargadores GaN, cables que no se pelan y baterías externas para no quedarte sin carga.',
    enlace: { texto: 'Ver cargadores y cables', href: cat('cargadores-y-cables') },
    enlaces: [
      { texto: 'Todos los cargadores', href: cat('cargadores-y-cables') },
      { texto: 'Cargador GaN 65 W', href: '/catalogo/cargador-gan-65w' },
      { texto: 'Cable USB-C trenzado', href: '/catalogo/cable-usb-c-trenzado-2m' },
      { texto: 'Batería externa', href: '/catalogo/bateria-externa-20000' },
      { texto: 'Cable HDMI 2.1', href: '/catalogo/cable-hdmi-2-1-2m' },
    ],
    destacado: 'cargador-gan-65w',
  },
  {
    id: 'perifericos',
    titulo: 'Periféricos',
    nombre: 'Audio y periféricos',
    eyebrow: 'Para trabajar y jugar',
    descripcion: 'Audífonos, mouse, teclados, cámaras y adaptadores probados en nuestro mostrador.',
    enlace: { texto: 'Ver periféricos', href: cat('perifericos') },
    enlaces: [
      { texto: 'Audio', href: cat('audio') },
      { texto: 'Periféricos', href: cat('perifericos') },
      { texto: 'Teclado mecánico RGB', href: '/catalogo/teclado-mecanico-rgb' },
      { texto: 'Mouse gamer', href: '/catalogo/mouse-gamer-ultraligero' },
      { texto: 'Cámara web Full HD', href: '/catalogo/camara-web-full-hd' },
      { texto: 'Hub USB de 7 puertos', href: '/catalogo/hub-usb-7-puertos' },
    ],
    destacado: 'audifonos-bluetooth-anc',
  },
  {
    id: 'componentes',
    titulo: 'Componentes',
    nombre: 'Componentes',
    eyebrow: 'Mejora y repara',
    descripcion: 'SSD, memorias RAM, pantallas y baterías. Te ayudamos a ver si son compatibles con tu equipo.',
    enlace: { texto: 'Ver repuestos', href: cat('repuestos') },
    enlaces: [
      { texto: 'Almacenamiento', href: cat('almacenamiento') },
      { texto: 'Repuestos', href: cat('repuestos') },
      { texto: 'SSD NVMe de 1 TB', href: '/catalogo/ssd-nvme-1tb' },
      { texto: 'Memoria RAM DDR4', href: '/catalogo/memoria-ram-ddr4-16gb' },
    ],
    destacado: 'ssd-nvme-1tb',
  },
  {
    id: 'propios',
    titulo: 'Marca propia',
    nombre: 'Marca propia',
    eyebrow: 'Hecho en el taller',
    descripcion: 'Kits armados por TecniFix con lo que usamos todos los días en el mostrador de reparación.',
    enlace: { texto: 'Ver herramientas', href: cat('herramientas') },
    enlaces: [
      { texto: 'Herramientas', href: cat('herramientas') },
      { texto: 'Kit de destornilladores', href: '/catalogo/kit-destornilladores-64' },
      { texto: 'Kit de mantenimiento', href: '/catalogo/kit-mantenimiento-pc' },
      { texto: 'Lo propio en la portada', href: '/#propios' },
    ],
    destacado: 'kit-destornilladores-64',
  },
  {
    id: 'ayuda',
    titulo: 'Ayuda',
    nombre: 'Ayuda',
    eyebrow: 'Te acompañamos',
    descripcion: '¿No sabes qué repuesto necesitas? Responde tres preguntas o revisa las dudas más comunes.',
    enlace: { texto: 'Abrir el asistente', href: '/#asistente' },
    enlaces: [
      { texto: 'Asistente de compra', href: '/#asistente' },
      { texto: 'Compra con respaldo', href: '/#respaldo' },
      { texto: 'Guías', href: '/#guias' },
      { texto: 'Preguntas frecuentes', href: '/#preguntas' },
      { texto: 'Opiniones de clientes', href: '/#opiniones' },
    ],
  },
];
