const DIGITOS_DO_CEP = 8;

export function cepComMascara(cep: string): string {
  return cep.length === DIGITOS_DO_CEP ? `${cep.slice(0, 5)}-${cep.slice(5)}` : cep;
}

export function cepSemMascara(texto: string): string | null {
  const digitos = texto.replace(/[\s.-]/g, '');
  return digitos === '' ? null : digitos;
}
