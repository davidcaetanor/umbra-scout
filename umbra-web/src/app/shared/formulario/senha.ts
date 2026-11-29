import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

// Mesma política da API (PoliticaDeSenha): NIST SP 800-63B, comprimento sem regra de composição; o teto é o do BCrypt.
export const MINIMO_DA_SENHA = 15;
export const LIMITE_DA_SENHA_EM_BYTES = 72;

export const senhaDentroDoLimite: ValidatorFn = (controle: AbstractControl<string>): ValidationErrors | null =>
  new TextEncoder().encode(controle.value ?? '').length > LIMITE_DA_SENHA_EM_BYTES ? { senhaLonga: true } : null;

export const senhaComOMinimo: ValidatorFn = (controle: AbstractControl<string>): ValidationErrors | null => {
  const valor = controle.value ?? '';
  return valor !== '' && [...valor].length < MINIMO_DA_SENHA ? { senhaCurta: { minimo: MINIMO_DA_SENHA } } : null;
};

export const validadoresDaSenhaNova: readonly ValidatorFn[] = [senhaComOMinimo, senhaDentroDoLimite];
