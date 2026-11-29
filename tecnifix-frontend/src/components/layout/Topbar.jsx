'use client';

import { useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { ChevronDown, ChevronRight, FlaskConical, LogOut, Menu } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { useAuth } from '@/hooks/useAuth';
import { menuParaRol, ROLES } from '@/lib/roles';
import { USAR_MOCKS } from '@/lib/mock';
import { Marca, NavegacionPanel } from './Sidebar';
import estilos from './Panel.module.css';

function iniciales(nombre = '') {
  return nombre.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
}

export default function Topbar() {
  const { usuario, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [menuAbierto, setMenuAbierto] = useState(false);
  const rol = ROLES[usuario.rol] ?? usuario.rol;
  const seccion = menuParaRol(usuario.rol).flatMap((grupo) => grupo.items)
    .find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));
  const cerrarMenu = () => setMenuAbierto(false);

  function cerrarSesion() {
    logout();
    router.replace('/login');
  }

  return (
    <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between gap-2 border-b border-border bg-background/95 px-3 backdrop-blur-xl md:px-8">
      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
        <Sheet open={menuAbierto} onOpenChange={setMenuAbierto}>
          <SheetTrigger asChild>
            <Button variant="outline" size="icon" className="size-10 shrink-0 rounded-lg lg:hidden" aria-label="Abrir menú">
              <Menu className="size-5" aria-hidden="true" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className={`${estilos.tema} w-[min(19rem,90vw)] overflow-y-auto border-border bg-card p-5`}>
            <SheetTitle className="sr-only">Menú del panel</SheetTitle>
            <SheetDescription className="sr-only">Secciones disponibles para tu rol</SheetDescription>
            <div className="grid gap-7">
              <Marca onNavegar={cerrarMenu} />
              <NavegacionPanel rol={usuario.rol} onNavegar={cerrarMenu} />
            </div>
          </SheetContent>
        </Sheet>
        <p className="flex min-w-0 items-center gap-2 text-sm">
          <span className={seccion ? 'hidden text-muted-foreground sm:inline' : 'text-muted-foreground'}>Panel</span>
          {seccion && <>
            <ChevronRight className="hidden size-3.5 shrink-0 text-muted-foreground sm:block" aria-hidden="true" />
            <span className="truncate font-semibold">{seccion.texto}</span>
          </>}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2 sm:gap-4">
        {USAR_MOCKS && <span className="inline-flex items-center gap-1.5 rounded-md border border-warning/30 bg-warning/10 px-2 py-1 text-xs font-semibold text-warning">
          <FlaskConical className="hidden size-3.5 sm:block" aria-hidden="true" /> Datos de prueba
        </span>}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-auto gap-2 rounded-xl p-1.5" aria-label={`Cuenta de ${usuario.nombre}, ${rol}`}>
              <span className="grid size-8 place-items-center rounded-lg bg-secondary font-display text-xs text-foreground">
                {iniciales(usuario.nombre)}
              </span>
              <span className="hidden max-w-36 text-left leading-tight sm:block">
                <span className="block truncate text-sm font-semibold">{usuario.nombre}</span>
                <span className="block text-xs text-muted-foreground">{rol}</span>
              </span>
              <ChevronDown className="hidden size-4 text-muted-foreground sm:block" aria-hidden="true" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className={`${estilos.tema} w-60`}>
            <DropdownMenuLabel>
              <span className="block truncate">{usuario.nombre}</span>
              <span className="block truncate text-xs font-normal text-muted-foreground">{usuario.email} · {rol}</span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={cerrarSesion} className="gap-2">
              <LogOut className="size-4" aria-hidden="true" /> Cerrar sesión
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
