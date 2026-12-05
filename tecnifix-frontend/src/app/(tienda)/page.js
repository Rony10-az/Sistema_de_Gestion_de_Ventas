// Portada de la tienda pública. Cada sección vive en components/tienda/inicio/.

import { Cintas } from '../../components/tienda/Cintas';
import { Asistente } from '../../components/tienda/inicio/Asistente';
import { BoletaViva } from '../../components/tienda/inicio/BoletaViva';
import { CadenaEscenario } from '../../components/tienda/inicio/CadenaEscenario';
import { Cierre } from '../../components/tienda/inicio/Cierre';
import { Hero } from '../../components/tienda/inicio/Hero';
import { Apoyo, KitDestacado, Responsable } from '../../components/tienda/inicio/Personas';
import { ProductosEscenario } from '../../components/tienda/inicio/ProductosEscenario';
import { Propios } from '../../components/tienda/inicio/Propios';
import { PruebasEscenario } from '../../components/tienda/inicio/PruebasEscenario';
import { ResenasEscenario } from '../../components/tienda/inicio/ResenasEscenario';
import { SeccionClara } from '../../components/tienda/inicio/SeccionClara';
import { Temporada } from '../../components/tienda/inicio/Temporada';
import { InicioReal } from '../../components/tienda/inicio/InicioReal';
import { DEMO_TIENDA } from '../../services/tienda.service';

export const metadata = {
  title: 'Repuestos y accesorios tecnológicos',
  description: 'Cargadores, audífonos, SSD, memorias y repuestos con stock real. Reserva en línea y recoge en tienda.',
};

export default function InicioTienda() {
  if (!DEMO_TIENDA) return <InicioReal />;

  return (
    <>
      <div data-seccion="Inicio">
        <Hero />
      </div>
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
  );
}
