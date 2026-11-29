'use client';

import { useCallback, useEffect, useState } from 'react';

export function useConsulta(consultar) {
  const [revision, setRevision] = useState(0);
  const [resultado, setResultado] = useState(null);
  const recargar = useCallback(() => setRevision((valor) => valor + 1), []);

  useEffect(() => {
    let vigente = true;
    consultar().then(
      (datos) => { if (vigente) setResultado({ consultar, revision, datos }); },
      (error) => { if (vigente) setResultado({ consultar, revision, error }); },
    );
    return () => { vigente = false; };
  }, [consultar, revision]);

  const actualizado = resultado?.consultar === consultar && resultado.revision === revision;
  return { datos: actualizado ? resultado.datos : null, error: actualizado ? resultado.error : null,
    cargando: !actualizado, recargar };
}

export async function cargarOpciones(listar) {
  const filtros = { pagina: 1, limite: 100 };
  const respuesta = await listar(filtros);
  const opciones = [...respuesta.data];
  for (let pagina = 2; pagina <= Math.ceil(respuesta.total / respuesta.limite); pagina++) {
    const siguiente = await listar({ ...filtros, pagina });
    opciones.push(...siguiente.data);
  }
  return opciones;
}
