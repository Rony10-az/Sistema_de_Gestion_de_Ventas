'use client';

// Elige el cliente de la venta. Se escribe el documento (DNI de 8 o RUC de 11 dígitos, o parte
// del nombre): con un documento completo que existe, se elige solo; si no, salen sugerencias.
// Si el cliente no existe, "Registrar cliente" abre el FormularioCliente de la sección Clientes.

import { useEffect, useRef, useState } from 'react';
import { UserPlus, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FormularioCliente } from '@/components/clientes/FormularioCliente';
import { crearCliente, existeDocumento, listarClientes } from '@/services/clientes.service';

const MINIMO = 3;

export function SelectorCliente({ cliente, onSeleccionar, deshabilitado }) {
  const [texto, setTexto] = useState('');
  const [sugerencias, setSugerencias] = useState([]);
  const [buscando, setBuscando] = useState(false);
  const [sinResultados, setSinResultados] = useState(false);
  const [errorBusqueda, setErrorBusqueda] = useState('');
  const [dialogo, setDialogo] = useState(false);
  const peticion = useRef(0);

  useEffect(() => {
    const id = ++peticion.current; // invalida cualquier búsqueda anterior
    const consulta = texto.trim();
    setSinResultados(false);
    setErrorBusqueda('');
    if (consulta.length < MINIMO) {
      setSugerencias([]);
      setBuscando(false);
      return undefined;
    }
    const espera = setTimeout(async () => {
      setBuscando(true);
      try {
        const { data } = await listarClientes({ buscar: consulta, limite: 5 });
        if (id !== peticion.current) return;
        const esDocumento = /^\d+$/.test(consulta) && (consulta.length === 8 || consulta.length === 11);
        const exacto = esDocumento ? data.find((c) => c.documento === consulta) : null;
        if (exacto) {
          onSeleccionar(exacto);
          setTexto('');
          setSugerencias([]);
          return;
        }
        setSugerencias(data);
        setSinResultados(data.length === 0);
      } catch (e) {
        if (id === peticion.current) setErrorBusqueda(e.message || 'No se pudo buscar el cliente');
      } finally {
        if (id === peticion.current) setBuscando(false);
      }
    }, 300);
    return () => clearTimeout(espera);
  }, [texto, onSeleccionar]);

  function elegir(elegido) {
    onSeleccionar(elegido);
    setTexto('');
    setSugerencias([]);
  }

  async function registrar(datos) {
    const nuevo = await crearCliente(datos);
    toast.success('Cliente registrado');
    elegir(nuevo);
  }

  return (
    <div className="flex flex-col gap-2">
      {cliente ? (
        <div className="flex items-start justify-between gap-2 rounded-xl border border-primary/40 bg-primary/10 p-3">
          <div className="min-w-0">
            <p className="text-sm font-medium leading-snug">{cliente.nombre}</p>
            <p className="text-xs text-muted-foreground">
              {cliente.tipo_documento} {cliente.documento}
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8 shrink-0"
            onClick={() => onSeleccionar(null)}
            disabled={deshabilitado}
            aria-label="Quitar cliente"
          >
            <X aria-hidden="true" />
          </Button>
        </div>
      ) : (
        <>
          <Input
            id="buscar-cliente"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
            disabled={deshabilitado}
            placeholder="DNI, RUC o nombre del cliente"
            aria-label="Buscar cliente por documento o nombre"
            autoComplete="off"
          />
          {buscando && <p className="text-xs text-muted-foreground">Buscando…</p>}
          {errorBusqueda && <p className="text-xs text-destructive">{errorBusqueda}</p>}
          {sugerencias.length > 0 && (
            <ul className="flex flex-col overflow-hidden rounded-xl border border-white/10">
              {sugerencias.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => elegir(c)}
                    className="flex w-full flex-col px-3 py-2 text-left text-sm hover:bg-white/[0.06] focus-visible:bg-white/[0.06] focus-visible:outline-none"
                  >
                    <span className="font-medium">{c.nombre}</span>
                    <span className="text-xs text-muted-foreground">
                      {c.tipo_documento} {c.documento}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {sinResultados && <p className="text-xs text-muted-foreground">No hay clientes con ese dato.</p>}
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="self-start"
            onClick={() => setDialogo(true)}
            disabled={deshabilitado}
          >
            <UserPlus aria-hidden="true" />
            Registrar cliente
          </Button>
        </>
      )}

      <FormularioCliente
        open={dialogo}
        onOpenChange={setDialogo}
        onGuardar={registrar}
        verificarDocumento={existeDocumento}
      />
    </div>
  );
}
