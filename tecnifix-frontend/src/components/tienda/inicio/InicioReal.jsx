'use client';

// Portada con la API: el diseño completo de la tienda. Productos, precios, stock y marcas
// salen del backend; reseñas, contacto, reciclaje y beneficios son contenido de muestra.

import { useCatalogoTienda } from '../../../context/CatalogoTiendaContext';
import { Cintas } from '../Cintas';
import { EstadoCatalogo } from '../EstadoCatalogo';
import { Asistente } from './Asistente';
import { BoletaViva } from './BoletaViva';
import { CadenaEscenario } from './CadenaEscenario';
import { Cierre } from './Cierre';
import { Hero } from './Hero';
import { Apoyo, KitDestacado, Responsable } from './Personas';
import { ProductosEscenario } from './ProductosEscenario';
import { Propios } from './Propios';
import { PruebasEscenario } from './PruebasEscenario';
import { ResenasEscenario } from './ResenasEscenario';
import { SeccionClara } from './SeccionClara';
import { Temporada } from './Temporada';

export function InicioReal() {
  const { productos, estado } = useCatalogoTienda();
  const listo = estado === 'listo';

  return (
    <>
      <div data-seccion="Inicio"><Hero /></div>
      {!listo && <div className="th-ancho"><EstadoCatalogo /></div>}
      {listo && !productos.length && <p className="th-ancho th-texto py-10">Todavía no hay productos publicados.</p>}
      {listo && productos.length > 0 && (
        <>
          <Cintas />
          <Temporada />
          <Asistente />
          <CadenaEscenario />
          <ProductosEscenario />
          <Propios />
          <BoletaViva />
          <PruebasEscenario />
          <ResenasEscenario />
          <Responsable />
          <KitDestacado />
          <Apoyo />
          <SeccionClara />
          <Cierre />
        </>
      )}
    </>
  );
}
