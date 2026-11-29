'use client';

import { Phone, Truck } from 'lucide-react';
import { CatalogoInventario } from '@/components/inventario/CatalogoInventario';
import { guardarProveedor, listarProveedores } from '@/services/proveedores.service';

const columnas = [
  { titulo: 'Razón social', principal: true, mostrar: (p) => <span className="font-semibold">{p.razon_social}</span> },
  { titulo: 'RUC', clase: 'whitespace-nowrap', mostrar: (p) => <span className="font-mono text-xs text-muted-foreground">{p.ruc}</span> },
  { titulo: 'Teléfono', mostrar: (p) => p.telefono ? (
    <a href={`tel:${p.telefono}`} className="inline-flex items-center gap-1.5 tabular-nums text-accent-foreground hover:underline">
      <Phone className="size-3.5 shrink-0" aria-hidden="true" /> {p.telefono}
    </a>
  ) : <span className="text-muted-foreground">Sin teléfono</span> },
];

const formulario = {
  tituloCrear: 'Nuevo proveedor',
  tituloEditar: 'Editar proveedor',
  instruccion: 'Registra el RUC y la razón social del proveedor.',
  mensajeAlta: 'Proveedor creado',
  mensajeEdicion: 'Proveedor actualizado',
  campoUnico: 'ruc',
  campos: [
    { nombre: 'ruc', etiqueta: 'RUC', inputMode: 'numeric', maxLength: 11, required: true },
    { nombre: 'razon_social', etiqueta: 'Razón social', maxLength: 150, required: true },
    { nombre: 'telefono', etiqueta: 'Teléfono (opcional)', type: 'tel', inputMode: 'numeric', maxLength: 9 },
  ],
  validar({ ruc, razon_social, telefono }) {
    const errores = {};
    if (!/^(10|20)\d{9}$/.test(ruc)) errores.ruc = 'Ingresa 11 dígitos que empiecen con 10 o 20.';
    if (razon_social.length < 3 || razon_social.length > 150) errores.razon_social = 'Escribe de 3 a 150 caracteres.';
    if (telefono && !/^\d{9}$/.test(telefono)) errores.telefono = 'Ingresa un teléfono de 9 dígitos.';
    return errores;
  },
  guardar: guardarProveedor,
};

export default function ProveedoresPage() {
  return <CatalogoInventario titulo="Proveedores" icono={Truck} descripcion="Consulta el RUC y los datos de contacto de tus proveedores."
    buscarPor="Buscar por razón social o RUC" vacio="No se encontraron proveedores" listar={listarProveedores}
    columnas={columnas} formulario={formulario} />;
}
