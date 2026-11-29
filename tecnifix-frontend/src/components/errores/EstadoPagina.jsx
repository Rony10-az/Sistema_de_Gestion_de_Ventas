import Image from 'next/image';
import Link from 'next/link';
import { CircleAlert, ShieldAlert } from 'lucide-react';
import { EscudoTecniFix } from '@/components/layout/EscudoTecniFix';
import { BotonReintentar } from './BotonReintentar';
import { erroresHttp, destinosError } from './codigos';
import estilos from './EstadoPagina.module.css';

const robots = {
  404: { src: '/imagenes/haro/robot-404.webp', ancho: 880, alto: 812 },
  500: { src: '/imagenes/haro/robot-500.webp', ancho: 880, alto: 802 },
};

export function EstadoPagina({ codigo, integrada = false, reintentar = false, acciones, detalle }) {
  const [titulo, descripcion] = erroresHttp[codigo];
  const robot = robots[codigo];
  const Icono = [401, 403, 423].includes(Number(codigo)) ? ShieldAlert : CircleAlert;
  const destinos = acciones ?? (reintentar ? [destinosError.panel] : [destinosError.inicio, destinosError.panel]);

  return (
    <section aria-labelledby="titulo-estado" className={`${estilos.pagina} ${integrada ? estilos.integrada : ''} ${robot ? estilos.ilustrada : ''}`}>
      {robot && !integrada && (
        <header className={estilos.cabecera}>
          <Link href="/" className={estilos.marca} aria-label="TecniFix, ir a la tienda">
            <EscudoTecniFix /> TecniFix
          </Link>
        </header>
      )}
      <div className={`${estilos.tarjeta} ${robot ? estilos.composicion : ''}`}>
        {!robot && <div className={estilos.numero}>
          <Icono className={estilos.icono} aria-hidden="true" />
          <p className={estilos.codigo} aria-label={`Código ${codigo}`}>{codigo}</p>
        </div>}
        <div className={robot ? estilos.texto : undefined}>
          {robot && <p className={estilos.codigo} aria-label={`Código ${codigo}`}>{codigo}</p>}
          <h1 className={estilos.titulo} id="titulo-estado">{titulo}</h1>
          <p className={estilos.descripcion}>{detalle || descripcion}</p>
          <div className={estilos.acciones}>
            {reintentar && <BotonReintentar className={`${estilos.accion} ${estilos.primaria}`} />}
            {destinos.map(({ href, texto }, indice) => (
              <Link key={href} href={href} className={`${estilos.accion} ${!reintentar && indice === 0 ? estilos.primaria : ''}`}>{texto}</Link>
            ))}
          </div>
        </div>
        {robot && <Image className={estilos.robot} src={robot.src} alt="" width={robot.ancho} height={robot.alto}
          sizes="(min-width: 900px) 45vw, 75vw" unoptimized />}
      </div>
    </section>
  );
}
