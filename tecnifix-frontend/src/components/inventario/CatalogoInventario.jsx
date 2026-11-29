'use client';

import { useCallback, useState } from 'react';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Buscador } from '@/components/ui/buscador';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { EncabezadoPagina } from '@/components/ui/encabezado-pagina';
import { CampoInventario } from './CampoInventario';
import { TablaInventario } from './TablaInventario';
import { useConsulta } from './useConsulta';

function FormularioCatalogo({ formulario, registro, onCerrar, onGuardar }) {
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
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{registro.id ? formulario.tituloEditar : formulario.tituloCrear}</DialogTitle>
          <DialogDescription>{formulario.instruccion}</DialogDescription>
        </DialogHeader>
        <form onSubmit={enviar} noValidate className="space-y-4">
          {formulario.campos.map(({ nombre, etiqueta, ...atributos }) => (
            <CampoInventario key={nombre} id={nombre} etiqueta={etiqueta} {...atributos}
              value={datos[nombre]} error={errores[nombre]} disabled={guardando}
              onChange={(e) => setDatos({ ...datos, [nombre]: e.target.value })} />
          ))}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onCerrar} disabled={guardando}>Cancelar</Button>
            <Button type="submit" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function CatalogoInventario({ titulo, descripcion, buscarPor, vacio, listar, columnas, formulario }) {
  const [pagina, setPagina] = useState(1);
  const [buscar, setBuscar] = useState('');
  const [registro, setRegistro] = useState(null);
  const consulta = useConsulta(useCallback(() => listar({ buscar, pagina }), [buscar, listar, pagina]));
  const buscarRegistros = useCallback((texto) => {
    setBuscar(texto);
    setPagina(1);
  }, []);
  const columnasConAcciones = [...columnas, {
    titulo: 'Acciones', clase: 'text-right',
    mostrar: (fila) => <Button variant="outline" size="sm" onClick={() => setRegistro(fila)}>Editar</Button>,
  }];

  function terminarGuardado() {
    if (!registro.id) setPagina(1);
    setRegistro(null);
    consulta.recargar();
  }

  return (
    <>
      <EncabezadoPagina titulo={titulo} descripcion={descripcion}>
        <Button onClick={() => setRegistro({})}><Plus className="size-4" aria-hidden="true" />{formulario.tituloCrear}</Button>
      </EncabezadoPagina>
      <div className="mb-5"><Buscador placeholder={buscarPor} onBuscar={buscarRegistros} /></div>
      <TablaInventario consulta={consulta} columnas={columnasConAcciones} onCambiarPagina={setPagina} vacio={vacio} />
      {registro && <FormularioCatalogo formulario={formulario} registro={registro}
        onCerrar={() => setRegistro(null)} onGuardar={terminarGuardado} />}
    </>
  );
}
