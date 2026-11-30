import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { VoltarAoTopoComponent } from './voltar-ao-topo.component';

@Component({
  imports: [VoltarAoTopoComponent],
  template: `<main id="conteudo"><h1>Catálogo</h1></main><umbra-voltar-ao-topo />`,
})
class TelaComTopo {}

describe('VoltarAoTopoComponent', () => {
  afterEach(() => vi.unstubAllGlobals());

  async function abrirRoladoAte(posicao: number): Promise<HTMLElement> {
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 800 });
    Object.defineProperty(window, 'scrollY', { configurable: true, value: posicao });
    const fixture = TestBed.createComponent(TelaComTopo);
    await fixture.whenStable();
    window.dispatchEvent(new Event('scroll'));
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('fica escondido antes de uma tela e meia de rolagem', async () => {
    const tela = await abrirRoladoAte(1200);

    expect(tela.querySelector('button')).toBeNull();
  });

  it('aparece depois de uma tela e meia, volta ao topo e leva o foco ao titulo', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    const rolar = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    const tela = await abrirRoladoAte(1201);

    const botao = tela.querySelector('button');
    expect(botao?.textContent?.trim()).toBe('Topo');
    botao?.click();

    expect(rolar).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
    expect(document.activeElement).toBe(tela.querySelector('h1'));
  });
});
