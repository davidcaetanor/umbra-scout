import { TestBed } from '@angular/core/testing';
import { digitadoAntesDaHidratacao } from './digitado-antes-da-hidratacao';

function ler(id: string): string | null {
  return TestBed.runInInjectionContext(() => digitadoAntesDaHidratacao(id));
}

describe('digitadoAntesDaHidratacao', () => {
  afterEach(() => document.getElementById('campo')?.remove());

  it('devolve o que ja esta escrito no campo da pagina pre-renderizada', () => {
    const campo = document.createElement('input');
    campo.id = 'campo';
    campo.value = 'hollow';
    document.body.appendChild(campo);

    expect(ler('campo')).toBe('hollow');
  });

  it('campo vazio ou ausente nao tem texto', () => {
    expect(ler('campo')).toBeNull();

    const campo = document.createElement('input');
    campo.id = 'campo';
    document.body.appendChild(campo);

    expect(ler('campo')).toBeNull();
  });

  it('elemento que nao e campo nao tem texto', () => {
    const div = document.createElement('div');
    div.id = 'campo';
    document.body.appendChild(div);

    expect(ler('campo')).toBeNull();
  });
});
