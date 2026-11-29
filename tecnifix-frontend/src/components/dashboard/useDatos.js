'use client';

// Carga un dato del dashboard. Cada bloque tiene el suyo, así que si una consulta falla
// solo ese bloque muestra el error y los demás siguen funcionando.
// `consultar` debe ser estable (una función fuera del componente o con useCallback).
// Devuelve { datos, cargando, error, recargar }.

import { useCallback, useEffect, useState } from 'react';

export function useDatos(consultar) {
  const [estado, setEstado] = useState({ datos: null, error: null, cargando: true });
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let vigente = true;
    setEstado((actual) => ({ ...actual, error: null, cargando: true }));
    consultar().then(
      (datos) => vigente && setEstado({ datos, error: null, cargando: false }),
      (error) => vigente && setEstado({ datos: null, error, cargando: false }),
    );
    return () => {
      vigente = false;
    };
  }, [consultar, revision]);

  const recargar = useCallback(() => setRevision((valor) => valor + 1), []);
  return { ...estado, recargar };
}
