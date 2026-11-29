'use client';

// Página /dashboard: resumen según el rol.
// admin: negocio completo · vendedor: sus ventas · almacenero: stock y compras.

import { DashboardAdmin } from '@/components/dashboard/DashboardAdmin';
import { DashboardAlmacenero } from '@/components/dashboard/DashboardAlmacenero';
import { DashboardVendedor } from '@/components/dashboard/DashboardVendedor';
import { useAuth } from '@/hooks/useAuth';

const VISTAS = { admin: DashboardAdmin, vendedor: DashboardVendedor, almacenero: DashboardAlmacenero };

export default function DashboardPage() {
  const { usuario } = useAuth();
  const Vista = VISTAS[usuario?.rol];
  // El layout del panel ya exige sesión; esto solo cubre el instante antes de tener el usuario.
  return Vista ? <Vista usuario={usuario} /> : null;
}
