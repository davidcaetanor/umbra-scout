import { DOCUMENT } from '@angular/common';
import { inject } from '@angular/core';

export function digitadoAntesDaHidratacao(idDoCampo: string): string | null {
  const campo = inject(DOCUMENT).getElementById(idDoCampo);
  const texto = campo instanceof HTMLInputElement ? campo.value : '';
  return texto === '' ? null : texto;
}
