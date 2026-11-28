import { TestBed } from '@angular/core/testing';
import { CapaExibida } from './capa-exibida';
import { CapaProdutoComponent } from './capa-produto.component';

const FAIXA: CapaExibida = { endereco: '/imagens/240/itad/a/banner300.jpg', alternativas: '', enquadramento: 'faixa' };
const FOTO: CapaExibida = {
  endereco: '/imagens/240/kabum/produtos/fotos/1/1_index_g.jpg',
  alternativas: '',
  enquadramento: 'foto',
};

async function montar(capa: CapaExibida | null, prioritaria = false) {
  const fixture = TestBed.createComponent(CapaProdutoComponent);
  fixture.componentRef.setInput('capa', capa);
  fixture.componentRef.setInput('prioritaria', prioritaria);
  await fixture.whenStable();
  const host = fixture.nativeElement as HTMLElement;
  return { host, imagem: host.querySelector('img') };
}

describe('CapaProdutoComponent', () => {
  it('capa prioritaria carrega logo e com prioridade alta', async () => {
    const { imagem } = await montar(FAIXA, true);

    expect(imagem?.getAttribute('loading')).toBe('eager');
    expect(imagem?.getAttribute('fetchpriority')).toBe('high');
  });

  it('capa comum espera a rolagem e nao pede prioridade', async () => {
    const { imagem } = await montar(FAIXA);

    expect(imagem?.getAttribute('loading')).toBe('lazy');
    expect(imagem?.hasAttribute('fetchpriority')).toBe(false);
  });

  it('faixa do jogo preenche o espaco, cortando as bordas', async () => {
    const { host, imagem } = await montar(FAIXA);

    expect(imagem?.classList).toContain('object-cover');
    expect(host.classList).not.toContain('bg-moldura-foto');
  });

  it('foto do hardware aparece inteira numa moldura clara', async () => {
    const { host, imagem } = await montar(FOTO);

    expect(imagem?.classList).toContain('object-contain');
    expect(imagem?.classList).not.toContain('object-cover');
    expect(host.classList).toContain('bg-moldura-foto');
    expect(host.classList).not.toContain('bg-superficie-elevada');
  });

  it('sem imagem mostra a galeria em 30% da altura, no cinza proprio, sem moldura', async () => {
    const { host, imagem } = await montar(null);

    expect(imagem).toBeNull();
    expect(host.querySelector('svg')?.classList).toContain('h-[30%]');
    expect(host.classList).toContain('text-sem-imagem');
    expect(host.classList).not.toContain('bg-moldura-foto');
  });

  it('foto que falha ao carregar perde a moldura e cai no icone', async () => {
    const fixture = TestBed.createComponent(CapaProdutoComponent);
    fixture.componentRef.setInput('capa', FOTO);
      await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;

    host.querySelector('img')!.dispatchEvent(new Event('error'));
    await fixture.whenStable();

    expect(host.querySelector('img')).toBeNull();
    expect(host.classList).not.toContain('bg-moldura-foto');
    expect(host.querySelector('svg')?.innerHTML).toBe((await montar(null)).host.querySelector('svg')?.innerHTML);
  });
});
