import './tienda.css';
import { CatalogoTiendaProvider } from '../../context/CatalogoTiendaContext';
import { CarritoProvider } from '../../context/CarritoContext';
import { Marco } from '../../components/tienda/Marco';
import { PieTienda } from '../../components/tienda/PieTienda';

export default function TiendaLayout({ children }) {
  return (
    <CatalogoTiendaProvider>
      <CarritoProvider>
        <Marco pie={<PieTienda />}>{children}</Marco>
      </CarritoProvider>
    </CatalogoTiendaProvider>
  );
}
