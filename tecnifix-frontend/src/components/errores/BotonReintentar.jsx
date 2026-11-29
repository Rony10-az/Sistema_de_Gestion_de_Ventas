'use client';

export function BotonReintentar({ className }) {
  return (
    <button type="button" className={className} onClick={() => window.location.reload()}>
      Reintentar
    </button>
  );
}
