import { TestBed } from '@angular/core/testing';
import { ListaDeMudancasComponent } from './lista-de-mudancas.component';
import { MudancaExibida } from './mudanca-exibida';

const mudanca = (data: string, menor = false): MudancaExibida => ({ data, texto: `Steam mudou em ${data}`, menor });

describe('ListaDeMudancasComponent', () => {
  async function montar(mudancas: MudancaExibida[]) {
    const fixture = TestBed.createComponent(ListaDeMudancasComponent);
    fixture.componentRef.setInput('mudancas', mudancas);
    await fixture.whenStable();
    return { fixture, tela: fixture.nativeElement as HTMLElement };
  }

  const itens = (tela: HTMLElement) => [...tela.querySelectorAll('li')].map((item) => item.textContent?.replace(/\s+/g, ' ').trim());

  it('mostra três, expande todas e recolhe', async () => {
    const { fixture, tela } = await montar([mudanca('20/11'), mudanca('17/11'), mudanca('12/11'), mudanca('07/11', true)]);
    const botao = () => tela.querySelector('button');

    expect(itens(tela)).toEqual(['20/11: Steam mudou em 20/11', '17/11: Steam mudou em 17/11', '07/11: Menor preço registrado: Steam mudou em 07/11']);
    expect(botao()?.textContent?.trim()).toBe('Ver todas (4)');
    expect(botao()?.getAttribute('aria-expanded')).toBe('false');

    botao()?.click();
    await fixture.whenStable();
    expect(itens(tela)).toHaveLength(4);
    expect(botao()?.textContent?.trim()).toBe('Ver menos');

    botao()?.click();
    await fixture.whenStable();
    expect(itens(tela)).toHaveLength(3);
  });

  it('expande no máximo dez, mantendo a do menor preço mesmo quando é antiga', async () => {
    const recentes = Array.from({ length: 14 }, (_, posicao) => mudanca(`${String(30 - posicao).padStart(2, '0')}/10`));
    const { fixture, tela } = await montar([...recentes, mudanca('01/09', true)]);
    const botao = () => tela.querySelector('button');

    expect(botao()?.textContent?.trim()).toBe('Ver mais (10)');
    botao()?.click();
    await fixture.whenStable();

    expect(itens(tela)).toHaveLength(10);
    expect(itens(tela).at(-1)).toBe('01/09: Menor preço registrado: Steam mudou em 01/09');
  });

  it('pinta só o trecho destacado, com o tom de promoção ou de alta', async () => {
    const { tela } = await montar([
      { data: '16/11', texto: 'Steam entrou em promoção por R$ 74,97 (70% abaixo do preço cheio)', destaque: { trecho: '(70% abaixo do preço cheio)', tom: 'promocao' }, menor: false },
      { data: '05/09', texto: 'Steam mudou o preço cheio para R$ 249,90 (+25%)', destaque: { trecho: '(+25%)', tom: 'alta' }, menor: false },
    ]);
    const destaques = [...tela.querySelectorAll('li span.font-medium')];

    expect(itens(tela)).toEqual([
      '16/11: Steam entrou em promoção por R$ 74,97 (70% abaixo do preço cheio)',
      '05/09: Steam mudou o preço cheio para R$ 249,90 (+25%)',
    ]);
    expect(destaques.map((trecho) => [trecho.textContent, trecho.className.includes('text-apoio'), trecho.className.includes('text-erro')])).toEqual([
      ['(70% abaixo do preço cheio)', true, false],
      ['(+25%)', false, true],
    ]);
  });

  it('sem mais mudanças não mostra o botão', async () => {
    const { tela } = await montar([mudanca('20/11'), mudanca('17/11')]);

    expect(tela.querySelector('button')).toBeNull();
  });
});
