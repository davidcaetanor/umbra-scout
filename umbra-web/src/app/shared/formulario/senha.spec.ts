import { FormControl } from '@angular/forms';
import { LIMITE_DA_SENHA_EM_BYTES, MINIMO_DA_SENHA, senhaComOMinimo, senhaDentroDoLimite } from './senha';

describe('regras da senha nova', () => {
  it('recusa abaixo do mínimo e aceita no mínimo', () => {
    expect(senhaComOMinimo(new FormControl('a'.repeat(MINIMO_DA_SENHA - 1)))).toEqual({ senhaCurta: { minimo: MINIMO_DA_SENHA } });
    expect(senhaComOMinimo(new FormControl('a'.repeat(MINIMO_DA_SENHA)))).toBeNull();
  });

  it('conta caracteres e não unidades de código', () => {
    expect(senhaComOMinimo(new FormControl('😀'.repeat(MINIMO_DA_SENHA - 1)))).not.toBeNull();
  });

  it('deixa o vazio para o obrigatório', () => {
    expect(senhaComOMinimo(new FormControl(''))).toBeNull();
  });

  it('conta o teto em bytes', () => {
    expect(senhaDentroDoLimite(new FormControl('a'.repeat(LIMITE_DA_SENHA_EM_BYTES)))).toBeNull();
    expect(senhaDentroDoLimite(new FormControl('ç'.repeat(37)))).toEqual({ senhaLonga: true });
  });
});
