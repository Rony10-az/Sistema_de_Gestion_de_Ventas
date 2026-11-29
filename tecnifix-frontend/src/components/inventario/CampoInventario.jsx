import { CampoFormulario } from '@/components/ui/campo-formulario';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export function CampoInventario({ id, etiqueta, error, ayuda, children, className, ...props }) {
  const Control = children ? 'select' : Input;
  return (
    <CampoFormulario id={id} etiqueta={etiqueta} error={error} ayuda={ayuda}>
      <Control
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className={cn(children && 'h-10 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50', className)}
        {...props}
      >
        {children}
      </Control>
    </CampoFormulario>
  );
}
