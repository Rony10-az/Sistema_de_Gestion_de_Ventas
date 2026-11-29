import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { erroresHttp } from '@/components/errores/codigos';

export const metadata = { title: 'Galería de errores' };

export default function GaleriaErrores() {
  return (
    <main className="mx-auto min-h-screen max-w-5xl px-5 py-10 sm:py-16">
      <Link href="/" className="text-sm text-accent-foreground hover:underline">Volver a la tienda</Link>
      <h1 className="mt-5 font-display text-4xl font-semibold">Páginas de error</h1>
      <p className="mb-8 mt-2 max-w-prose text-muted-foreground">
        Vistas de referencia para revisar los mensajes y los accesos de recuperación de TecniFix.
      </p>
      <ul className="grid gap-3 sm:grid-cols-2">
        {Object.entries(erroresHttp).map(([codigo, [titulo]]) => (
          <li key={codigo}>
            <Link href={`/errores/${codigo}`} className="flex min-h-14 items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <span className="font-mono font-semibold text-accent-foreground">{codigo}</span>
              <span className="min-w-0 flex-1">{titulo}</span>
              <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
