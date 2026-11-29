'use client';

import { Suspense, useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, ArrowRight, Boxes, Eye, EyeOff, FlaskConical, LoaderCircle, Wrench } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { CampoFormulario } from '@/components/ui/campo-formulario';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { USAR_MOCKS } from '@/lib/mock';
import { ROLES } from '@/lib/roles';
import { CLAVE_DE_PRUEBA, usuariosDePrueba } from '@/mocks/auth.mock';
import estilos from './login.module.css';

const CORREO_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function rutaDeRetorno(valor) {
  const base = 'https://tecnifix.local';
  if (!valor?.startsWith('/')) return '/dashboard';
  try {
    const ruta = new URL(valor, base);
    if (ruta.origin === base && !/^\/login(?:\/|$)/i.test(ruta.pathname)) {
      return ruta.pathname + ruta.search + ruta.hash;
    }
  } catch {
    return '/dashboard';
  }
  return '/dashboard';
}

function validar({ email, password }) {
  const errores = {};
  if (!email.trim()) errores.email = 'Escribe tu correo.';
  else if (!CORREO_VALIDO.test(email.trim())) errores.email = 'Escribe un correo válido.';
  if (!password) errores.password = 'Escribe tu contraseña.';
  return errores;
}

function FormularioLogin() {
  const { usuario, cargando, login } = useAuth();
  const router = useRouter();
  const destino = rutaDeRetorno(useSearchParams().get('siguiente'));
  const [valores, setValores] = useState({ email: '', password: '' });
  const [errores, setErrores] = useState({});
  const [errorGeneral, setErrorGeneral] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [verClave, setVerClave] = useState(false);

  useEffect(() => {
    if (!cargando && usuario) router.replace(destino);
  }, [cargando, usuario, destino, router]);

  function cambiar(campo, valor) {
    setValores((actuales) => ({ ...actuales, [campo]: valor }));
    setErrores((actuales) => ({ ...actuales, [campo]: undefined }));
    setErrorGeneral('');
  }

  async function enviar(e) {
    e.preventDefault();
    if (enviando || cargando) return;
    const encontrados = validar(valores);
    setErrores(encontrados);
    setErrorGeneral('');
    if (Object.keys(encontrados).length) return;

    setEnviando(true);
    try {
      const u = await login(valores.email.trim(), valores.password);
      toast.success(`Bienvenido, ${u.nombre}`);
      router.replace(destino);
    } catch (error) {
      if (error.campos) setErrores(error.campos);
      setErrorGeneral(error.status === 401
        ? 'Correo o contraseña incorrectos.'
        : error.message || 'No se pudo iniciar sesión.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      <form onSubmit={enviar} noValidate className="grid gap-5">
        {errorGeneral && (
          <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-foreground">
            {errorGeneral}
          </p>
        )}
        <CampoFormulario id="email" etiqueta="Correo" error={errores.email}>
          <Input id="email" type="email" autoComplete="username" required disabled={enviando} value={valores.email}
            placeholder="nombre@tecnifix.pe" onChange={(e) => cambiar('email', e.target.value)}
            aria-invalid={Boolean(errores.email)} aria-describedby={errores.email ? 'email-error' : undefined}
            className="h-12 rounded-xl bg-black/20" />
        </CampoFormulario>
        <CampoFormulario id="password" etiqueta="Contraseña" error={errores.password}>
          <div className="relative">
            <Input id="password" type={verClave ? 'text' : 'password'} autoComplete="current-password" required
              disabled={enviando} value={valores.password} onChange={(e) => cambiar('password', e.target.value)}
              aria-invalid={Boolean(errores.password)} aria-describedby={errores.password ? 'password-error' : undefined}
              className="h-12 rounded-xl bg-black/20 pr-14" />
            <button type="button" onClick={() => setVerClave((v) => !v)}
              className="absolute inset-y-0 right-1 grid w-11 place-items-center rounded-lg text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label={verClave ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
              {verClave ? <EyeOff className="size-5" aria-hidden="true" /> : <Eye className="size-5" aria-hidden="true" />}
            </button>
          </div>
        </CampoFormulario>
        <Button type="submit" size="lg" disabled={enviando || cargando} className="w-full justify-between rounded-xl px-5 normal-case tracking-normal">
          {enviando ? 'Ingresando…' : 'Ingresar'}
          {enviando ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <ArrowRight aria-hidden="true" />}
        </Button>
      </form>
      {USAR_MOCKS && (
        <section aria-labelledby="roles-prueba" className="mt-7 border-t border-border pt-6">
          <h2 id="roles-prueba" className="flex items-center gap-2 text-sm font-semibold">
            <FlaskConical className="size-4 text-accent-foreground" aria-hidden="true" /> Accesos de prueba
          </h2>
          <p className="mb-3 mt-1 text-sm text-muted-foreground">Elige un rol para completar el formulario.</p>
          <div className="flex flex-wrap gap-2">
            {usuariosDePrueba.map((u) => (
              <Button key={u.email} type="button" variant="outline" size="sm" disabled={enviando}
                aria-pressed={valores.email === u.email && valores.password === CLAVE_DE_PRUEBA}
                className="min-h-9 rounded-lg aria-pressed:border-primary aria-pressed:bg-primary/15"
                onClick={() => {
                  setValores({ email: u.email, password: CLAVE_DE_PRUEBA });
                  setErrores({});
                  setErrorGeneral('');
                  setVerClave(false);
                }}>
                {ROLES[u.rol]}
              </Button>
            ))}
          </div>
        </section>
      )}
    </>
  );
}

export default function LoginPage() {
  return (
    <main className={estilos.pagina}>
      <aside className={estilos.imagen}>
        <Image src="/imagenes/haro/mesa-reparacion.jpg" alt="" fill priority unoptimized sizes="(min-width: 851px) 50vw, 0px" />
        <div className={estilos.imagenTexto}>
          <Boxes className="mb-4 size-7 text-accent-foreground" aria-hidden="true" />
          <p className="font-display text-4xl font-semibold leading-tight tracking-tight text-white xl:text-5xl">Ventas e inventario en un solo panel.</p>
        </div>
      </aside>
      <section className={estilos.acceso} aria-labelledby="titulo-login">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
          <Link href="/" className="inline-flex items-center gap-2.5 font-display text-xl font-semibold" aria-label="TecniFix, ir a la tienda">
            <span className="degradado-marca grid size-9 place-items-center rounded-xl"><Wrench className="size-4" aria-hidden="true" /></span>
            TecniFix
          </Link>
          <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="size-4" aria-hidden="true" /> Volver a la tienda
          </Link>
        </div>
        <div className="rounded-2xl border border-border bg-card/70 p-5 shadow-xl sm:p-8">
          <h1 id="titulo-login" className="font-display text-3xl font-semibold tracking-tight text-white">Iniciar sesión</h1>
          <p className="mb-7 mt-2 text-sm text-muted-foreground">Accede al panel con tu cuenta de TecniFix.</p>
          <Suspense fallback={<Skeleton className="h-52 w-full" />}>
            <FormularioLogin />
          </Suspense>
        </div>
      </section>
    </main>
  );
}
