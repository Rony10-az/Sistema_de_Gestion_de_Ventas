// Layout de la tienda pública (portada, catálogo y ficha de producto): cabecera con mega
// menú, carrito lateral, elementos fijos y pie. El panel interno usa (panel)/layout.js.

import './tienda.css';
import { CarritoProvider } from '../../context/CarritoContext';
import { Marco } from '../../components/tienda/Marco';
import { PieTienda } from '../../components/tienda/PieTienda';

export default function TiendaLayout({ children }) {
  return (
    <CarritoProvider>
      <Marco pie={<PieTienda />}>{children}</Marco>
    </CarritoProvider>
  );
}
