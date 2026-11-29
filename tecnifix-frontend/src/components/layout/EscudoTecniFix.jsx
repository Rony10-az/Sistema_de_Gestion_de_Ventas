import Image from 'next/image';

export const ESCUDO_TECNIFIX = '/imagenes/haro/escudo-tecnifix.webp';

export function EscudoTecniFix({ size = 40, className }) {
  return (
    <Image src={ESCUDO_TECNIFIX} alt="" width={size} height={size}
      className={className} unoptimized />
  );
}
