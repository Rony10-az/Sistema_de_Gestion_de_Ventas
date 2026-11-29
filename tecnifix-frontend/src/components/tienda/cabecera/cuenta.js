'use client';

// Cuenta regresiva de la campaña de temporada. Devuelve null hasta que corre en el
// navegador (así el servidor y el navegador pintan lo mismo al cargar).

import { useEffect, useState } from 'react';

function calcular() {
  const ahora = new Date();
  const anio = ahora.getFullYear();
  const hitos = [
    { fecha: new Date(anio, 11, 1), texto: 'las ofertas empiezan en' },
    { fecha: new Date(anio, 11, 25), texto: 'las ofertas terminan en' },
    { fecha: new Date(anio + 1, 11, 1), texto: 'la próxima campaña empieza en' },
  ];
  const hito = hitos.find((h) => h.fecha > ahora);
  const resto = Math.floor((hito.fecha - ahora) / 1000);
  return {
    texto: hito.texto,
    dias: Math.floor(resto / 86400),
    horas: Math.floor((resto % 86400) / 3600),
    minutos: Math.floor((resto % 3600) / 60),
    segundos: resto % 60,
  };
}

export function useCuentaRegresiva() {
  const [cuenta, setCuenta] = useState(null);
  useEffect(() => {
    setCuenta(calcular());
    const id = setInterval(() => setCuenta(calcular()), 1000);
    return () => clearInterval(id);
  }, []);
  return cuenta;
}
