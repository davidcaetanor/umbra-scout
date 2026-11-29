import { tokenDoFragmento } from './token-do-fragmento';

describe('tokenDoFragmento', () => {
  it('lê o token do fragmento do link', () => {
    expect(tokenDoFragmento('#token=abc_DEF-123')).toBe('abc_DEF-123');
  });

  it('devolve nulo sem token', () => {
    expect(tokenDoFragmento('')).toBeNull();
    expect(tokenDoFragmento('#token=')).toBeNull();
    expect(tokenDoFragmento('#outra=coisa')).toBeNull();
  });
});
