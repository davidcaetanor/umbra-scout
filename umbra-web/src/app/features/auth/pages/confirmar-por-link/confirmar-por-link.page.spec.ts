import { Location } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { LinksDaContaService } from '../../data/links-da-conta.service';
import { ConfirmarPorLinkPage } from './confirmar-por-link.page';

const TOKEN = 'A'.repeat(43);

describe('ConfirmarPorLinkPage', () => {
  let fixture: ComponentFixture<ConfirmarPorLinkPage>;
  let confirmar: ReturnType<typeof vi.fn>;
  let substituir: ReturnType<typeof vi.spyOn>;

  async function abrir(fragmento: string): Promise<HTMLElement> {
    window.history.replaceState(null, '', `/confirmar-troca-de-email${fragmento}`);
    TestBed.configureTestingModule({
      imports: [ConfirmarPorLinkPage],
      providers: [provideRouter([]), { provide: LinksDaContaService, useValue: { confirmar } }],
    });
    substituir = vi.spyOn(TestBed.inject(Location), 'replaceState');
    fixture = TestBed.createComponent(ConfirmarPorLinkPage);
    fixture.componentRef.setInput('acao', 'troca-de-email');
    await estabilizar();
    return fixture.nativeElement as HTMLElement;
  }

  async function estabilizar(): Promise<void> {
    await new Promise((pronto) => setTimeout(pronto));
    await fixture.whenStable();
  }

  async function clicar(tela: HTMLElement): Promise<void> {
    tela.querySelector<HTMLButtonElement>('button')!.click();
    await estabilizar();
  }

  const titulo = (tela: HTMLElement): string => tela.querySelector('h1')!.textContent!.trim();

  beforeEach(() => {
    confirmar = vi.fn();
  });

  it('tira o token da barra e só confirma no clique', async () => {
    confirmar.mockResolvedValue('confirmado');
    const tela = await abrir(`#token=${TOKEN}`);

    expect(substituir).toHaveBeenCalledWith('/confirmar-troca-de-email');
    expect(confirmar).not.toHaveBeenCalled();
    expect(titulo(tela)).toBe('Confirmar novo email');

    await clicar(tela);

    expect(confirmar).toHaveBeenCalledWith('troca-de-email', TOKEN);
    expect(titulo(tela)).toBe('Email trocado');
  });

  it('sem token leva a Minha conta', async () => {
    const tela = await abrir('');

    expect(titulo(tela)).toBe('Link sem validade');
    expect(tela.querySelector('a')?.getAttribute('href')).toBe('/conta');
  });

  it('link recusado leva a Minha conta', async () => {
    confirmar.mockResolvedValue('recusado');
    const tela = await abrir(`#token=${TOKEN}`);

    await clicar(tela);

    expect(titulo(tela)).toBe('Link sem validade');
  });

  it.each([
    ['conflito', 'passou a ser usado por outra conta'],
    ['aguarde', 'Muitas tentativas seguidas.'],
    ['falha', 'Não foi possível concluir agora.'],
  ])('resultado %s mantem o botao e explica', async (resultado, mensagem) => {
    confirmar.mockResolvedValue(resultado);
    const tela = await abrir(`#token=${TOKEN}`);

    await clicar(tela);

    expect(titulo(tela)).toBe('Confirmar novo email');
    expect(tela.textContent).toContain(mensagem);
  });

  it('ignora o segundo clique enquanto confirma', async () => {
    confirmar.mockReturnValue(new Promise(() => undefined));
    const tela = await abrir(`#token=${TOKEN}`);

    tela.querySelector<HTMLButtonElement>('button')!.click();
    tela.querySelector<HTMLButtonElement>('button')!.click();
    await estabilizar();

    expect(confirmar).toHaveBeenCalledTimes(1);
  });
});
