import { cepComMascara, cepSemMascara } from './cep';

describe('cep', () => {
  it('põe a máscara só no CEP de 8 dígitos', () => {
    expect(cepComMascara('01310100')).toBe('01310-100');
    expect(cepComMascara('0131')).toBe('0131');
  });

  it('tira a máscara e trata o vazio como ausente', () => {
    expect(cepSemMascara(' 01.310-100 ')).toBe('01310100');
    expect(cepSemMascara(' - ')).toBeNull();
  });
});
