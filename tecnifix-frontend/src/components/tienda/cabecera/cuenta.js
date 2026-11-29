'use client';

// Cuenta regresiva en tiempo real hasta Navidad (y, ya pasada, hasta Año Nuevo).
// Devuelve null hasta que corre en el navegador (así servidor y navegador pintan lo mismo).

import { useEffect, useState } from 'react';

function calcular() {
  const ahora = new Date();
  const anio = ahora.getFullYear();
  const hitos = [
    { fecha: new Date(anio, 11, 25), nombre: 'Navidad' },
    { fecha: new Date(anio + 1, 0, 1), nombre: 'Año Nuevo' },
    { fecha: new Date(anio + 1, 11, 25), nombre: 'Navidad' },
  ];
  const hito = hitos.find((h) => h.fecha > ahora);
  const resto = Math.floor((hito.fecha - ahora) / 1000);
  return {
    nombre: hito.nombre,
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
