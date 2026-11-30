import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export const MINIMO_DA_SENHA = 15;
export const LIMITE_DA_SENHA_EM_BYTES = 72;

export const senhaDentroDoLimite: ValidatorFn = (controle: AbstractControl<string>): ValidationErrors | null =>
  new TextEncoder().encode(controle.value ?? '').length > LIMITE_DA_SENHA_EM_BYTES ? { senhaLonga: true } : null;

export const senhaComOMinimo: ValidatorFn = (controle: AbstractControl<string>): ValidationErrors | null => {
  const valor = controle.value ?? '';
  return valor !== '' && [...valor].length < MINIMO_DA_SENHA ? { senhaCurta: { minimo: MINIMO_DA_SENHA } } : null;
};

export const validadoresDaSenhaNova: readonly ValidatorFn[] = [senhaComOMinimo, senhaDentroDoLimite];
