// Estado de una cuenta: Inactiva, Bloqueada (hasta cuándo, en hora de Lima) o Activa.

import { Badge } from '@/components/ui/badge';
import { formatearFechaHoraLima } from '@/services/fechas-lima';

// ¿Tiene un bloqueo vigente? (bloqueado_hasta en el futuro)
export function estaBloqueado(usuario) {
  return Boolean(usuario.bloqueado_hasta) && new Date(usuario.bloqueado_hasta) > new Date();
}

export function BadgeEstadoUsuario({ usuario }) {
  if (!usuario.activo) return <Badge variant="outline" className="border-rose-400/35 bg-rose-400/10 text-rose-200">Inactiva</Badge>;
  if (estaBloqueado(usuario)) {
    return (
      <Badge variant="outline" className="border-amber-400/40 bg-amber-400/10 text-amber-200">
        Bloqueada hasta {formatearFechaHoraLima(usuario.bloqueado_hasta)}
      </Badge>
    );
  }
  return <Badge variant="secondary">Activa</Badge>;
}
