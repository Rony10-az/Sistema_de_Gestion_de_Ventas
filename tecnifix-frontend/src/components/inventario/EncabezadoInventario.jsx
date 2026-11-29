import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';

export function EncabezadoInventario({ titulo, descripcion, volver, icono: Icono, children }) {
  return (
    <header className="mb-6 rounded-2xl border border-white/10 bg-gradient-to-br from-[#21162f] to-[#16121e] p-5 sm:p-7">
      {volver && (
        <Link href={volver.href} className="mb-4 inline-flex min-h-8 items-center gap-1.5 rounded text-sm text-accent-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <ChevronLeft className="size-4" aria-hidden="true" /> {volver.texto}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          {Icono && <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-primary/30 bg-primary/15 text-accent-foreground">
            <Icono className="size-5" aria-hidden="true" />
          </span>}
          <div className="min-w-0">
            <h1 className="break-words font-display text-3xl font-semibold leading-tight tracking-tight text-white sm:text-4xl">{titulo}</h1>
            {descripcion && <p className="mt-1.5 max-w-prose text-sm text-muted-foreground">{descripcion}</p>}
          </div>
        </div>
        {children && <div className="flex flex-wrap gap-2">{children}</div>}
      </div>
    </header>
  );
}
