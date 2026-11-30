import { CHAVE_DA_LEITURA_CLARA, gravarLeituraClara, lerLeituraClara } from './preferencia-de-leitura';

describe('preferencia de leitura', () => {
  afterEach(() => localStorage.clear());

  it('comeca escura e guarda a escolha clara', () => {
    expect(lerLeituraClara(localStorage)).toBe(false);

    gravarLeituraClara(localStorage, true);
    expect(localStorage.getItem(CHAVE_DA_LEITURA_CLARA)).toBe('sim');
    expect(lerLeituraClara(localStorage)).toBe(true);

    gravarLeituraClara(localStorage, false);
    expect(localStorage.getItem(CHAVE_DA_LEITURA_CLARA)).toBeNull();
  });

  it('segue escura quando o navegador bloqueia o armazenamento', () => {
    const bloqueado = {
      getItem: () => {
        throw new Error('bloqueado');
      },
      setItem: () => {
        throw new Error('bloqueado');
      },
    } as unknown as Storage;

    expect(lerLeituraClara(bloqueado)).toBe(false);
    expect(() => gravarLeituraClara(bloqueado, true)).not.toThrow();
    expect(lerLeituraClara(null)).toBe(false);
  });
});
