'use client';

import { useCallback, useRef, useState } from 'react';
import { Pencil, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Buscador } from '@/components/ui/buscador';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { CampoInventario } from './CampoInventario';
import { EncabezadoInventario } from './EncabezadoInventario';
import { TablaInventario } from './TablaInventario';
import { useConsulta } from './useConsulta';
import estilos from '@/components/layout/Panel.module.css';

function FormularioCatalogo({ formulario, registro, onCerrar, onGuardar, alRestaurarFoco }) {
  const [datos, setDatos] = useState(() => Object.fromEntries(
    formulario.campos.map(({ nombre }) => [nombre, registro[nombre] ?? '']),
  ));
  const [errores, setErrores] = useState({});
  const [guardando, setGuardando] = useState(false);

  async function enviar(e) {
    e.preventDefault();
    const cuerpo = Object.fromEntries(Object.entries(datos).map(([nombre, valor]) => [nombre, valor.trim()]));
    const locales = formulario.validar(cuerpo);
    setErrores(locales);
    if (Object.keys(locales).length) return;

    setGuardando(true);
    try {
      await formulario.guardar(cuerpo, registro.id);
      toast.success(registro.id ? formulario.mensajeEdicion : formulario.mensajeAlta);
      onGuardar();
    } catch (error) {
      setErrores(error.campos ?? (error.status === 409 ? { [formulario.campoUnico]: error.message } : {}));
      toast.error(error.message);
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Dialog open onOpenChange={(abierto) => { if (!abierto && !guardando) onCerrar(); }}>
      <DialogContent onCloseAutoFocus={alRestaurarFoco} className={`${estilos.tema} max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-2xl border-border bg-card`}>
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">{registro.id ? formulario.tituloEditar : formulario.tituloCrear}</DialogTitle>
          <DialogDescription>{formulario.instruccion}</DialogDescription>
        </DialogHeader>
        <form onSubmit={enviar} noValidate className="space-y-4">
          {formulario.campos.map(({ nombre, etiqueta, ...atributos }) => (
            <CampoInventario key={nombre} id={nombre} etiqueta={etiqueta} {...atributos}
              value={datos[nombre]} error={errores[nombre]} disabled={guardando}
              onChange={(e) => {
                setDatos({ ...datos, [nombre]: e.target.value });
                setErrores({ ...errores, [nombre]: undefined });
              }} />
          ))}
          <DialogFooter>
            <Button type="button" variant="outline" className="rounded-lg" onClick={onCerrar} disabled={guardando}>Cancelar</Button>
            <Button type="submit" className="rounded-lg normal-case tracking-normal" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function CatalogoInventario({ titulo, descripcion, icono, buscarPor, vacio, listar, columnas, formulario }) {
  const [pagina, setPagina] = useState(1);
  const [buscar, setBuscar] = useState('');
  const [registro, setRegistro] = useState(null);
  const activador = useRef(null);
  const botonAlta = useRef(null);
  const consulta = useConsulta(useCallback(() => listar({ buscar, pagina }), [buscar, listar, pagina]));
  const buscarRegistros = useCallback((texto) => {
    setBuscar(texto);
    setPagina(1);
  }, []);
  const columnasConAcciones = [...columnas, {
    titulo: 'Acciones', clase: 'md:text-right',
    mostrar: (fila) => <Button variant="outline" size="sm" className="rounded-lg" onClick={(e) => abrir(fila, e)}>
      <Pencil aria-hidden="true" /> Editar
    </Button>,
  }];

  function abrir(fila, evento) {
    activador.current = evento.currentTarget;
    setRegistro(fila);
  }

  function terminarGuardado() {
    if (!registro.id) setPagina(1);
    setRegistro(null);
    consulta.recargar();
  }

  return (
    <>
      <EncabezadoInventario titulo={titulo} descripcion={descripcion} icono={icono}>
        <Button ref={botonAlta} className="rounded-lg normal-case tracking-normal" onClick={(e) => abrir({}, e)}>
          <Plus aria-hidden="true" /> {formulario.tituloCrear}
        </Button>
      </EncabezadoInventario>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4">
        <Buscador placeholder={buscarPor} onBuscar={buscarRegistros} />
        <span aria-live="polite" className="text-sm text-muted-foreground">
          {consulta.datos && `${consulta.datos.total} en el listado`}
        </span>
      </div>
      <TablaInventario consulta={consulta} columnas={columnasConAcciones} onCambiarPagina={setPagina} vacio={vacio} />
      {registro && <FormularioCatalogo formulario={formulario} registro={registro}
        onCerrar={() => setRegistro(null)} onGuardar={terminarGuardado}
        alRestaurarFoco={(e) => {
          e.preventDefault();
          (activador.current?.isConnected ? activador.current : botonAlta.current)?.focus();
        }} />}
    </>
  );
}
