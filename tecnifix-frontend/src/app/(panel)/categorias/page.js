'use client';

import { Tags } from 'lucide-react';
import { CatalogoInventario } from '@/components/inventario/CatalogoInventario';
import { guardarCategoria, listarCategorias } from '@/services/categorias.service';

const columnas = [{ titulo: 'Nombre', mostrar: (categoria) => <span className="font-semibold">{categoria.nombre}</span> }];
const formulario = {
  tituloCrear: 'Nueva categoría',
  tituloEditar: 'Editar categoría',
  instruccion: 'Usa un nombre único de 3 a 60 caracteres.',
  mensajeAlta: 'Categoría creada',
  mensajeEdicion: 'Categoría actualizada',
  campoUnico: 'nombre',
  campos: [{ nombre: 'nombre', etiqueta: 'Nombre', maxLength: 60, required: true }],
  validar: ({ nombre }) => nombre.length >= 3 && nombre.length <= 60 ? {} : { nombre: 'Escribe de 3 a 60 caracteres.' },
  guardar: guardarCategoria,
};

export default function CategoriasPage() {
  return <CatalogoInventario titulo="Categorías" icono={Tags} descripcion="Organiza el catálogo por tipos de repuesto."
    buscarPor="Buscar por nombre" vacio="No se encontraron categorías" listar={listarCategorias}
    columnas={columnas} formulario={formulario} />;
}
