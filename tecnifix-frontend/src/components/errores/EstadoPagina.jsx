import Link from 'next/link';
import { CircleAlert, FileQuestion, ShieldAlert } from 'lucide-react';
import { erroresHttp, destinosError } from './codigos';
import estilos from './EstadoPagina.module.css';

export function EstadoPagina({ codigo, integrada = false, reintentar, acciones = [destinosError.inicio, destinosError.panel], detalle }) {
  const [titulo, descripcion] = erroresHttp[codigo];
  const Icono = [401, 403, 423].includes(Number(codigo)) ? ShieldAlert : Number(codigo) === 404 ? FileQuestion : CircleAlert;

  return (
    <section aria-labelledby="titulo-estado" className={`${estilos.pagina} ${integrada ? estilos.integrada : ''}`}>
      <div className={estilos.tarjeta}>
        <div className={estilos.numero}>
          <Icono className={estilos.icono} aria-hidden="true" />
          <p className={estilos.codigo} aria-label={`Código ${codigo}`}>{codigo}</p>
        </div>
        <div>
          <h1 className={estilos.titulo} id="titulo-estado">{titulo}</h1>
          <p className={estilos.descripcion}>{detalle || descripcion}</p>
          <div className={estilos.acciones}>
            {reintentar && <button type="button" className={`${estilos.accion} ${estilos.primaria}`} onClick={reintentar}>Reintentar</button>}
            {acciones.map(({ href, texto }, indice) => (
              <Link key={href} href={href} className={`${estilos.accion} ${!reintentar && indice === 0 ? estilos.primaria : ''}`}>{texto}</Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
