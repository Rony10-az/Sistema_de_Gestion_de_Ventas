'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowUpRight, ChartColumn, LayoutDashboard, Package, PackagePlus, ReceiptText, Tags, Truck, UserCog, Users, Wrench,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { menuParaRol } from '@/lib/roles';

const ICONOS = {
  dashboard: LayoutDashboard,
  productos: Package,
  categorias: Tags,
  proveedores: Truck,
  compras: PackagePlus,
  ventas: ReceiptText,
  clientes: Users,
  reportes: ChartColumn,
  usuarios: UserCog,
};

export function Marca({ onNavegar }) {
  return (
    <Link href="/dashboard" onClick={onNavegar} className="flex items-center gap-3 rounded-xl px-2 py-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <span className="grid size-10 shrink-0 place-items-center rounded-[0.8rem] border border-primary/40 bg-primary/20 text-accent-foreground">
        <Wrench className="size-5" aria-hidden="true" />
      </span>
      <span className="font-display text-xl font-semibold tracking-tight text-white">TecniFix</span>
    </Link>
  );
}

export function NavegacionPanel({ rol, onNavegar }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Secciones del panel" className="grid gap-5">
      {menuParaRol(rol).map((grupo) => (
        <div key={grupo.grupo}>
          <p className="mb-1 px-3 text-xs font-semibold text-muted-foreground">{grupo.grupo}</p>
          <ul className="grid gap-1">
            {grupo.items.map((item) => {
              const Icono = ICONOS[item.icono];
              const activo = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <li key={item.href}>
                  <Link href={item.href} onClick={onNavegar}
                    aria-current={activo ? (pathname === item.href ? 'page' : 'location') : undefined}
                    className={cn(
                      'group flex min-h-11 items-center gap-3 rounded-lg border px-3 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      activo ? 'border-primary/30 bg-primary/15 text-white' : 'border-transparent text-muted-foreground hover:bg-white/[0.06] hover:text-foreground',
                    )}>
                    {Icono && <Icono className={cn('size-4 shrink-0', activo && 'text-accent-foreground')} aria-hidden="true" />}
                    <span className="min-w-0 flex-1">{item.texto}</span>
                    {activo && <span className="size-1.5 rounded-full bg-accent-foreground" aria-hidden="true" />}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export default function Sidebar({ rol }) {
  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-7 overflow-y-auto border-r border-white/10 bg-[#15111e] p-4 lg:flex">
      <Marca />
      <NavegacionPanel rol={rol} />
      <Link href="/" className="mt-auto flex min-h-11 items-center justify-between gap-2 rounded-lg border border-border px-3 text-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        Ir a la tienda <ArrowUpRight className="size-4" aria-hidden="true" />
      </Link>
    </aside>
  );
}
