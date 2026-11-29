'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ajustarStock } from '@/services/inventario.service';
import estilos from '@/components/layout/Panel.module.css';
import { CampoInventario } from './CampoInventario';
import { enteroValido } from './validacion';

export function AjusteStock({ producto, onAjustar }) {
  const [abierto, setAbierto] = useState(false);
  const [cantidad, setCantidad] = useState('');
  const [motivo, setMotivo] = useState('');
  const [errores, setErrores] = useState({});
  const [guardando, setGuardando] = useState(false);

  function cambiarAbierto(valor) {
    if (guardando) return;
    if (valor) {
      setCantidad('');
      setMotivo('');
      setErrores({});
    }
    setAbierto(valor);
  }

  async function enviar(e) {
    e.preventDefault();
    const locales = {};
    if (!enteroValido(cantidad, -1000000, 1000000) || Number(cantidad) === 0) {
      locales.cantidad = 'Ingresa un entero distinto de cero, entre −1 000 000 y 1 000 000.';
    } else if (producto.stock + Number(cantidad) < 0) {
      locales.cantidad = 'El ajuste dejaría el stock en negativo.';
    }
    const razon = motivo.trim();
    if (razon.length < 5 || razon.length > 200) locales.motivo = 'El motivo debe tener entre 5 y 200 caracteres.';
    setErrores(locales);
    if (Object.keys(locales).length) return;

    setGuardando(true);
    try {
      await ajustarStock({ producto_id: producto.id, cantidad: Number(cantidad), motivo: razon });
      toast.success('Stock ajustado');
      setAbierto(false);
      onAjustar();
    } catch (error) {
      setErrores(error.campos ?? (error.status === 409 ? { cantidad: error.message } : {}));
      toast.error(error.message);
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Dialog open={abierto} onOpenChange={cambiarAbierto}>
      <DialogTrigger asChild><Button variant="outline">Ajustar stock</Button></DialogTrigger>
      <DialogContent className={`${estilos.tema} border-border bg-card`}>
        <DialogHeader>
          <DialogTitle>Ajustar stock</DialogTitle>
          <DialogDescription>{producto.nombre} · Stock actual: {producto.stock}</DialogDescription>
        </DialogHeader>
        <form onSubmit={enviar} noValidate className="space-y-4">
          <CampoInventario id="ajuste-cantidad" etiqueta="Cantidad" type="number" step="1" required
            ayuda="Usa un valor positivo para sumar o negativo para restar." value={cantidad}
            error={errores.cantidad} disabled={guardando} onChange={(e) => setCantidad(e.target.value)} />
          <CampoInventario id="ajuste-motivo" etiqueta="Motivo" value={motivo} maxLength={200} required
            error={errores.motivo} disabled={guardando} onChange={(e) => setMotivo(e.target.value)} />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => cambiarAbierto(false)} disabled={guardando}>Cancelar</Button>
            <Button type="submit" disabled={guardando}>{guardando ? 'Guardando…' : 'Registrar ajuste'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
