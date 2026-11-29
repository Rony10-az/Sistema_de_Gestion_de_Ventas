export function enteroValido(valor, minimo, maximo) {
  return /^-?\d+$/.test(valor) && Number(valor) >= minimo && Number(valor) <= maximo;
}

export function importeValido(valor, minimo) {
  return /^\d+(\.\d{1,2})?$/.test(valor) && Number(valor) >= minimo && Number(valor) <= 99999999.99;
}
